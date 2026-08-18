const db = require('../config/db');

async function getActiveConnections(statusFilter) {
  let sql = `
    SELECT c.*, u.username, u.name, u.role, u.department, u.year
    FROM connections c
    JOIN users u ON c.user_id = u.id
  `;
  const params = [];

  if (statusFilter) {
    sql += ' WHERE c.status = ?';
    params.push(statusFilter);
  }

  sql += ' ORDER BY c.connected_at DESC LIMIT 50';

  const connections = await db.query(sql, params);
  return connections;
}

module.exports = {
  getActiveConnections
};
