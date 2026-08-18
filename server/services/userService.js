const db = require('../config/db');

async function fetchUsers(filters = {}) {
  const { dept, year, role } = filters;
  let sql = 'SELECT id, username, name, role, department, year, created_at FROM users WHERE 1=1';
  const params = [];

  if (dept) {
    sql += ' AND department = ?';
    params.push(dept);
  }
  if (year) {
    sql += ' AND year = ?';
    params.push(parseInt(year, 10));
  }
  if (role) {
    sql += ' AND role = ?';
    params.push(role);
  }

  sql += ' ORDER BY role DESC, name ASC';
  const users = await db.query(sql, params);
  return users;
}

async function fetchOnlineUsers() {
  const sql = `
    SELECT DISTINCT u.id, u.username, u.name, u.role, u.department, u.year, c.ip_address, c.port, c.socket_id, c.connected_at
    FROM connections c
    JOIN users u ON c.user_id = u.id
    WHERE c.status = 'ACTIVE'
    ORDER BY c.connected_at DESC
  `;
  const onlineUsers = await db.query(sql);
  return onlineUsers;
}

module.exports = {
  fetchUsers,
  fetchOnlineUsers
};
