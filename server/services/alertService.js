const db = require('../config/db');

async function createAndBroadcastAlert(adminId, alertData) {
  const { title, message, priority, target_type, target_dept, target_year } = alertData;

  if (!title || typeof title !== 'string' || !title.trim()) {
    const error = new Error('Alert title is required.');
    error.statusCode = 400;
    throw error;
  }

  if (!message || typeof message !== 'string' || !message.trim()) {
    const error = new Error('Alert message is required.');
    error.statusCode = 400;
    throw error;
  }

  const validPriority = ['EMERGENCY', 'IMPORTANT', 'NORMAL'].includes(priority) ? priority : 'NORMAL';
  const validTargetType = ['ALL', 'DEPARTMENT', 'YEAR', 'DEPT_YEAR'].includes(target_type) ? target_type : 'ALL';

  if (['DEPARTMENT', 'DEPT_YEAR'].includes(validTargetType) && !target_dept) {
    const error = new Error('Target department must be specified for DEPARTMENT target type.');
    error.statusCode = 400;
    throw error;
  }

  if (['YEAR', 'DEPT_YEAR'].includes(validTargetType) && !target_year) {
    const error = new Error('Target academic year must be specified for YEAR target type.');
    error.statusCode = 400;
    throw error;
  }

  const parsedYear = target_year ? parseInt(target_year, 10) : null;

  // 1. Save alert record
  const alertResult = await db.query(
    `INSERT INTO alerts (title, message, priority, target_type, target_dept, target_year, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [title.trim(), message.trim(), validPriority, validTargetType, target_dept || null, parsedYear, adminId]
  );

  const alertId = alertResult.insertId || Date.now();

  // 2. Find targeted students
  let studentQuery = `SELECT id, username, name, department, year FROM users WHERE role = 'STUDENT'`;
  const queryParams = [];

  if (validTargetType === 'DEPARTMENT' && target_dept) {
    studentQuery += ` AND department = ?`;
    queryParams.push(target_dept);
  } else if (validTargetType === 'YEAR' && parsedYear) {
    studentQuery += ` AND year = ?`;
    queryParams.push(parsedYear);
  } else if (validTargetType === 'DEPT_YEAR') {
    if (target_dept) {
      studentQuery += ` AND department = ?`;
      queryParams.push(target_dept);
    }
    if (parsedYear) {
      studentQuery += ` AND year = ?`;
      queryParams.push(parsedYear);
    }
  }

  const targetedStudents = await db.query(studentQuery, queryParams);

  // 3. Create alert_delivery tracking rows set to PENDING
  for (const student of targetedStudents) {
    await db.query(
      `INSERT INTO alert_delivery (alert_id, user_id, status) VALUES (?, ?, 'PENDING')`,
      [alertId, student.id]
    );
  }

  const createdAlert = {
    id: alertId,
    title: title.trim(),
    message: message.trim(),
    priority: validPriority,
    target_type: validTargetType,
    target_dept: target_dept || null,
    target_year: parsedYear,
    created_by: adminId,
    created_at: new Date().toISOString()
  };

  return {
    alert: createdAlert,
    targetedStudents
  };
}

async function getAlertsForUser(user) {
  if (user.role === 'ADMIN') {
    const alerts = await db.query(`
      SELECT a.*, 
             u.name as creator_name,
             (SELECT COUNT(*) FROM alert_delivery ad WHERE ad.alert_id = a.id) as targeted_count,
             (SELECT COUNT(*) FROM alert_delivery ad WHERE ad.alert_id = a.id AND ad.status IN ('DELIVERED', 'ACKNOWLEDGED')) as delivered_count,
             (SELECT COUNT(*) FROM alert_delivery ad WHERE ad.alert_id = a.id AND ad.status = 'ACKNOWLEDGED') as acknowledged_count,
             (SELECT COUNT(*) FROM alert_delivery ad WHERE ad.alert_id = a.id AND ad.status = 'PENDING') as pending_count
      FROM alerts a
      JOIN users u ON a.created_by = u.id
      ORDER BY a.created_at DESC
    `);
    return alerts;
  } else {
    const userAlerts = await db.query(`
      SELECT a.*, ad.status as delivery_status, ad.delivered_at, ad.acknowledged_at
      FROM alert_delivery ad
      JOIN alerts a ON ad.alert_id = a.id
      WHERE ad.user_id = ?
      ORDER BY a.created_at DESC
    `, [user.id]);
    return userAlerts;
  }
}

async function getAlertById(alertId, requestingUser) {
  const alerts = await db.query('SELECT * FROM alerts WHERE id = ?', [alertId]);
  if (alerts.length === 0) {
    const error = new Error('Alert not found.');
    error.statusCode = 404;
    throw error;
  }

  // Students may only read alerts they were targeted for.
  // Return the same generic 404 so no alert existence is leaked
  // to users outside the targeted group.
  if (requestingUser && requestingUser.role === 'STUDENT') {
    const delivery = await db.query(
      'SELECT id FROM alert_delivery WHERE alert_id = ? AND user_id = ?',
      [alertId, requestingUser.id]
    );
    if (delivery.length === 0) {
      const error = new Error('Alert not found.');
      error.statusCode = 404;
      throw error;
    }
  }

  return alerts[0];
}

async function acknowledgeAlert(alertId, userId) {
  // Check if delivery record exists for user
  const deliveries = await db.query(
    'SELECT * FROM alert_delivery WHERE alert_id = ? AND user_id = ?',
    [alertId, userId]
  );

  if (deliveries.length === 0) {
    const error = new Error(`Alert #${alertId} is not assigned to student #${userId}.`);
    error.statusCode = 404;
    throw error;
  }

  const currentDelivery = deliveries[0];
  const now = new Date().toISOString();

  // Prevent duplicate acknowledgement overwrite
  if (currentDelivery.status === 'ACKNOWLEDGED') {
    return {
      message: 'Alert already acknowledged previously.',
      alertId,
      acknowledgedAt: currentDelivery.acknowledged_at || now,
      alreadyAcknowledged: true
    };
  }





  
//6. Layer 7 Application ACK (Reliable Delivery)
  // Update status to ACKNOWLEDGED
  await db.query(
    `UPDATE alert_delivery 
     SET status = 'ACKNOWLEDGED', acknowledged_at = CURRENT_TIMESTAMP 
     WHERE alert_id = ? AND user_id = ?`,
    [alertId, userId]
  );

  return {
    message: 'Alert acknowledged successfully.',
    alertId,
    acknowledgedAt: now,
    alreadyAcknowledged: false
  };
}

async function getAlertStatusDetails(alertId) {
  const alert = await getAlertById(alertId);

  const deliveries = await db.query(`
    SELECT ad.*, u.username, u.name, u.department, u.year,
           (SELECT COUNT(*) FROM connections c WHERE c.user_id = u.id AND c.status = 'ACTIVE') as is_online
    FROM alert_delivery ad
    JOIN users u ON ad.user_id = u.id
    WHERE ad.alert_id = ?
    ORDER BY ad.status DESC, u.name ASC
  `, [alertId]);

  const targeted = deliveries.length;
  const acknowledged = deliveries.filter(d => d.status === 'ACKNOWLEDGED').length;
  const delivered = deliveries.filter(d => d.status === 'DELIVERED' || d.status === 'ACKNOWLEDGED').length;
  const pending = deliveries.filter(d => d.status === 'PENDING').length;
  const offline = deliveries.filter(d => d.status === 'PENDING' && !d.is_online).length;

  return {
    alert,
    summary: {
      targeted,
      delivered,
      acknowledged,
      pending,
      offline
    },
    breakdown: deliveries
  };
}

module.exports = {
  createAndBroadcastAlert,
  getAlertsForUser,
  getAlertById,
  acknowledgeAlert,
  getAlertStatusDetails
};
