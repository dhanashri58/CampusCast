const url = require('url');

class Router {
  constructor() {
    this.routes = [];
  }

  use(pathPrefix, ...handlers) {
    if (typeof pathPrefix === 'function') {
      this.routes.push({ method: 'ALL', path: '*', handlers: [pathPrefix, ...handlers], isMiddleware: true });
    } else if (pathPrefix.routes) {
      // Router mounted on path
      pathPrefix.routes.forEach(r => {
        const fullPath = (pathPrefix === '/' ? '' : pathPrefix) + (r.path === '/' ? '' : r.path);
        this.routes.push({ ...r, path: fullPath });
      });
    } else {
      this.routes.push({ method: 'ALL', path: pathPrefix, handlers, isMiddleware: true });
    }
  }

  get(path, ...handlers) {
    this.routes.push({ method: 'GET', path, handlers });
  }

  post(path, ...handlers) {
    this.routes.push({ method: 'POST', path, handlers });
  }

  put(path, ...handlers) {
    this.routes.push({ method: 'PUT', path, handlers });
  }

  delete(path, ...handlers) {
    this.routes.push({ method: 'DELETE', path, handlers });
  }

  matchRoute(method, path) {
    for (const route of this.routes) {
      if (route.isMiddleware) continue;
      if (route.method !== 'ALL' && route.method !== method) continue;

      const params = this.parsePathParams(route.path, path);
      if (params !== null) {
        return { route, params };
      }
    }
    return null;
  }

  parsePathParams(routePath, actualPath) {
    const routeParts = routePath.split('/').filter(Boolean);
    const actualParts = actualPath.split('/').filter(Boolean);

    if (routeParts.length !== actualParts.length) return null;

    const params = {};
    for (let i = 0; i < routeParts.length; i++) {
      if (routeParts[i].startsWith(':')) {
        const paramName = routeParts[i].substring(1);
        params[paramName] = actualParts[i];
      } else if (routeParts[i] !== actualParts[i]) {
        return null;
      }
    }
    return params;
  }
}

function expressLite() {
  const mainRouter = new Router();

  function app(req, res) {
    app.handle(req, res);
  }

  app.routes = mainRouter.routes;
  app.use = (prefix, ...handlers) => {
    if (typeof prefix === 'string' && handlers[0] && handlers[0].routes) {
      const subRouter = handlers[0];
      subRouter.routes.forEach(r => {
        const cleanPrefix = prefix.endsWith('/') ? prefix.slice(0, -1) : prefix;
        const cleanPath = r.path.startsWith('/') ? r.path : '/' + r.path;
        mainRouter.routes.push({
          ...r,
          path: cleanPrefix + cleanPath
        });
      });
    } else if (typeof prefix === 'function') {
      mainRouter.routes.push({ method: 'ALL', path: '*', handlers: [prefix, ...handlers], isMiddleware: true });
    } else {
      mainRouter.routes.push({ method: 'ALL', path: prefix, handlers, isMiddleware: true });
    }
  };

  app.get = (...args) => mainRouter.get(...args);
  app.post = (...args) => mainRouter.post(...args);
  app.put = (...args) => mainRouter.put(...args);
  app.delete = (...args) => mainRouter.delete(...args);

  app.handle = async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    req.path = parsedUrl.pathname;
    req.query = parsedUrl.query || {};
    req.params = {};
    req.body = {};

    // Response helper methods
    res.header = (key, value) => res.setHeader(key, value);
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
      return res;
    };
    res.sendStatus = (code) => {
      res.statusCode = code;
      res.end();
      return res;
    };

    // CORS preflight handling
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }

    // Read body if POST/PUT
    if (req.method === 'POST' || req.method === 'PUT') {
      let bodyData = '';
      await new Promise((resolve) => {
        req.on('data', chunk => { bodyData += chunk.toString(); });
        req.on('end', () => {
          if (bodyData) {
            try {
              req.body = JSON.parse(bodyData);
            } catch (e) {
              req.body = {};
            }
          }
          resolve();
        });
      });
    }

    // Match route
    const match = mainRouter.matchRoute(req.method, req.path);
    if (!match) {
      // Check error 404 handler
      const notFoundRoute = mainRouter.routes.find(r => r.handlers[0] && r.handlers[0].name === 'notFoundHandler');
      if (notFoundRoute) {
        return notFoundRoute.handlers[0](req, res);
      }
      return res.status(404).json({ success: false, error: 'NotFound', message: `Route ${req.method} ${req.path} not found` });
    }

    req.params = match.params;
    const handlers = match.route.handlers;

    let index = 0;
    const next = (err) => {
      if (err) {
        const errorRoute = mainRouter.routes.find(r => r.handlers[0] && r.handlers[0].name === 'errorHandler');
        if (errorRoute) {
          return errorRoute.handlers[0](err, req, res, next);
        }
        return res.status(err.statusCode || 500).json({ success: false, message: err.message || 'Internal Error' });
      }

      index++;
      if (index < handlers.length) {
        try {
          handlers[index](req, res, next);
        } catch (e) {
          next(e);
        }
      }
    };

    try {
      handlers[0](req, res, next);
    } catch (e) {
      next(e);
    }
  };

  app.listen = (port, host, callback) => {
    const server = http.createServer(app.handle);
    server.listen(port, host, callback);
    return server;
  };

  return app;
}

expressLite.Router = function() {
  return new Router();
};

module.exports = expressLite;
