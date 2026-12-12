const http = require('http');
const fs = require('fs');
const path = require('path');

// Self-contained .env file reader
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = match[2] || '';
        if (value.length > 0 && value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') {
          value = value.replace(/^"|"$/g, '');
        }
        process.env[key] = value.trim();
      }
    });
  }
} catch (e) {
  // Ignore env read error
}

const express = require('./config/expressLite');
const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const alertRoutes = require('./routes/alertRoutes');
const connectionRoutes = require('./routes/connectionRoutes');
const { initSocketManager } = require('./websocket/socketManager');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const server = http.createServer((req, res) => app.handle(req, res));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/connections', connectionRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'CampusCast Emergency Alert & Ack Backend System',
    timestamp: new Date().toISOString(),
    engine: db.isUsingFallback() ? 'Data Engine (Lab Mode)' : 'MySQL InnoDB Engine'
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = parseInt(process.env.PORT || '5000', 10);

async function startServer() {
  await db.initDb();
  initSocketManager(server);



//tcp client server ke bich cnt topic 1













  server.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`🚀 CampusCast Node.js Server listening on http://0.0.0.0:${PORT}`);
    console.log(`📡 WebSocket endpoint ready on ws://localhost:${PORT}`);
    console.log(`=======================================================`);
  });
}

startServer().catch(err => console.error('Failed to launch server:', err));
