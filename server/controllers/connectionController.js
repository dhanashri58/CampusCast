const connectionService = require('../services/connectionService');

async function getConnections(req, res, next) {
  try {
    const connections = await connectionService.getActiveConnections(req.query.status);
    return res.status(200).json({
      success: true,
      count: connections.length,
      connections
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getConnections
};
