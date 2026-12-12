const alertService = require('../services/alertService');
const { getSocketManager } = require('../websocket/socketManager');

async function createAlert(req, res, next) {
  try {
    const adminId = req.user.id;
    const { alert, targetedStudents } = await alertService.createAndBroadcastAlert(adminId, req.body);



















    
    // Trigger real-time WebSocket push broadcast if socket manager is running
    const socketManager = getSocketManager();
    if (socketManager) {
      socketManager.broadcastNewAlert(alert, targetedStudents.map(s => s.id));
    }

    return res.status(201).json({
      success: true,
      message: 'Alert created and broadcast successfully',
      alert,
      targetedCount: targetedStudents.length
    });
  } catch (error) {
    next(error);
  }
}

async function getAlerts(req, res, next) {
  try {
    const alerts = await alertService.getAlertsForUser(req.user);
    return res.status(200).json({
      success: true,
      alerts
    });
  } catch (error) {
    next(error);
  }
}

async function getAlertById(req, res, next) {
  try {
    const alertId = parseInt(req.params.id, 10);
    if (isNaN(alertId)) {
      const error = new Error('Invalid alert ID.');
      error.statusCode = 400;
      throw error;
    }
    const alert = await alertService.getAlertById(alertId, req.user);
    return res.status(200).json({
      success: true,
      alert
    });
  } catch (error) {
    next(error);
  }
}

async function acknowledgeAlert(req, res, next) {
  try {
    const alertId = parseInt(req.params.id, 10);
    if (isNaN(alertId)) {
      const error = new Error('Invalid alert ID.');
      error.statusCode = 400;
      throw error;
    }

    const userId = req.user.id;
    const userName = req.user.name || req.user.username;
    const result = await alertService.acknowledgeAlert(alertId, userId);

    // Trigger real-time socket acknowledgement update to Admin dashboard
    const socketManager = getSocketManager();
    if (socketManager) {
      socketManager.handleAcknowledgement(alertId, userId, userName);
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      alertId: result.alertId,
      acknowledgedAt: result.acknowledgedAt,
      alreadyAcknowledged: result.alreadyAcknowledged
    });
  } catch (error) {
    next(error);
  }
}

async function getAlertStatus(req, res, next) {
  try {
    const alertId = parseInt(req.params.id, 10);
    if (isNaN(alertId)) {
      const error = new Error('Invalid alert ID.');
      error.statusCode = 400;
      throw error;
    }

    const statusData = await alertService.getAlertStatusDetails(alertId);
    return res.status(200).json({
      success: true,
      alert: statusData.alert,
      summary: statusData.summary,
      breakdown: statusData.breakdown
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createAlert,
  getAlerts,
  getAlertById,
  acknowledgeAlert,
  getAlertStatus
};
