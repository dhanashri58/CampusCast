const crypto = require('crypto');
let mysql = null;
try {
  mysql = require('mysql2/promise');
} catch (e) {
  // mysql2 package optional wrapper
}

let pool = null;
let useFallbackStore = false;

///3. Database Fallback Data 
// In-Memory Database Data Store
const fallbackStore = {
  users: [
    { id: 1, username: 'admin', password_hash: '$2b$10$E2.W0O1L1K8J7H6G5F4E3D2C1B0A9F8E7D6C5B4A3Z2Y1X0W9V8U7', name: 'System Administrator', role: 'ADMIN', department: null, year: null, created_at: new Date().toISOString() },
    { id: 2, username: 'student1', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Rahul Sharma', role: 'STUDENT', department: 'Computer Engineering', year: 3, created_at: new Date().toISOString() },
    { id: 3, username: 'student2', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Priya Patel', role: 'STUDENT', department: 'Computer Engineering', year: 3, created_at: new Date().toISOString() },
    { id: 4, username: 'student3', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Amit Verma', role: 'STUDENT', department: 'Computer Engineering', year: 3, created_at: new Date().toISOString() },
    { id: 5, username: 'student4', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Neha Gupta', role: 'STUDENT', department: 'Computer Engineering', year: 2, created_at: new Date().toISOString() },
    { id: 6, username: 'student5', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Rohan Mehta', role: 'STUDENT', department: 'Information Technology', year: 3, created_at: new Date().toISOString() },
    { id: 7, username: 'student6', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Ananya Singh', role: 'STUDENT', department: 'Information Technology', year: 2, created_at: new Date().toISOString() },
    { id: 8, username: 'student7', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Vikram Joshi', role: 'STUDENT', department: 'Electronics & Telecom', year: 4, created_at: new Date().toISOString() },
    { id: 9, username: 'student8', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Sneha Kulkarni', role: 'STUDENT', department: 'Mechanical Engineering', year: 1, created_at: new Date().toISOString() },
    { id: 10, username: 'student9', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Devendra Rao', role: 'STUDENT', department: 'Computer Engineering', year: 4, created_at: new Date().toISOString() },
    { id: 11, username: 'student10', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Tanvi Deshmukh', role: 'STUDENT', department: 'Information Technology', year: 4, created_at: new Date().toISOString() },
    { id: 12, username: 'student11', password_hash: '$2b$10$w8T.N0Oq4lH9s8F7E6D5C4B3A2Z1Y0X9W8V7U6T5S4R3Q2P1O0N9M', name: 'Yash Vardhan', role: 'STUDENT', department: 'Electronics & Telecom', year: 2, created_at: new Date().toISOString() }
  ],
  alerts: [
    { id: 1, title: 'CAMPUS EMERGENCY - FIRE DRILL', message: 'Evacuate Main Building via North stairwell.', priority: 'EMERGENCY', target_type: 'DEPT_YEAR', target_dept: 'Computer Engineering', target_year: 3, created_by: 1, created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: 2, title: 'MID-SEMESTER EXAM REVISION', message: 'Lab practicals shifted to Hall B.', priority: 'IMPORTANT', target_type: 'DEPT_YEAR', target_dept: 'Computer Engineering', target_year: 3, created_by: 1, created_at: new Date(Date.now() - 1800000).toISOString() }
  ],
  alert_delivery: [
    { id: 1, alert_id: 1, user_id: 2, status: 'ACKNOWLEDGED', delivered_at: new Date(Date.now() - 3500000).toISOString(), acknowledged_at: new Date(Date.now() - 3000000).toISOString(), created_at: new Date().toISOString() },
    { id: 2, alert_id: 1, user_id: 3, status: 'ACKNOWLEDGED', delivered_at: new Date(Date.now() - 3500000).toISOString(), acknowledged_at: new Date(Date.now() - 2500000).toISOString(), created_at: new Date().toISOString() },
    { id: 3, alert_id: 1, user_id: 4, status: 'DELIVERED', delivered_at: new Date(Date.now() - 3500000).toISOString(), acknowledged_at: null, created_at: new Date().toISOString() },
    { id: 4, alert_id: 2, user_id: 2, status: 'ACKNOWLEDGED', delivered_at: new Date(Date.now() - 1700000).toISOString(), acknowledged_at: new Date(Date.now() - 1200000).toISOString(), created_at: new Date().toISOString() },
    { id: 5, alert_id: 2, user_id: 3, status: 'DELIVERED', delivered_at: new Date(Date.now() - 1700000).toISOString(), acknowledged_at: null, created_at: new Date().toISOString() },
    { id: 6, alert_id: 2, user_id: 4, status: 'PENDING', delivered_at: null, acknowledged_at: null, created_at: new Date().toISOString() }
  ],
  connections: [],
  nextId: { users: 13, alerts: 3, alert_delivery: 7, connections: 1 }
};

async function initDb() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || 'root';
  const database = process.env.DB_NAME || 'campuscast';
  const port = parseInt(process.env.DB_PORT || '3306', 10);

  if (!mysql) {
    console.log('ℹ️ Running in resilient Data Engine mode.');
    useFallbackStore = true;
    return;
  }

  try {
    const rootConn = await mysql.createConnection({ host, user, password, port });
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
    await rootConn.end();

    pool = mysql.createPool({
      host,
      user,
      password,
      database,
      port,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    console.log('✅ Connected to MySQL Database Server successfully.');
  } catch (err) {
    console.warn(`⚠️ MySQL Connection note (${err.message}). Engaging resilient Data Engine.`);
    useFallbackStore = true;
  }
}

async function query(sql, params = []) {
  if (!useFallbackStore && pool) {
    try {
      const [rows] = await pool.query(sql, params);
      return rows;
    } catch (err) {
      console.warn('MySQL Query Execution fallback:', err.message);
    }
  }

  // --- Fallback Data Engine Query Router ---
  const s = sql.trim();

  // SELECT users by username
  if (s.includes('FROM users') && s.includes('WHERE username =')) {
    const username = params[0];
    const u = fallbackStore.users.find(x => x.username === username);
    return u ? [u] : [];
  }

  // SELECT user by id
  if (s.includes('FROM users') && s.includes('WHERE id =')) {
    const id = params[0];
    const u = fallbackStore.users.find(x => x.id == id);
    return u ? [u] : [];
  }

  // SELECT users
  if (s.includes('FROM users')) {
    let list = [...fallbackStore.users];
    if (s.includes("role = 'STUDENT'")) {
      list = list.filter(u => u.role === 'STUDENT');
    }
    if (s.includes('department =')) {
      const dept = params[0];
      list = list.filter(u => u.department === dept);
    }
    if (s.includes('year =')) {
      const yr = params[params.length - 1];
      list = list.filter(u => u.year == yr);
    }
    if (s.includes('role = ?')) {
      const r = params[params.length - 1];
      list = list.filter(u => u.role === r);
    }
    return list;
  }

  // INSERT INTO alerts
  if (s.startsWith('INSERT INTO alerts')) {
    const newAlert = {
      id: fallbackStore.nextId.alerts++,
      title: params[0],
      message: params[1],
      priority: params[2],
      target_type: params[3],
      target_dept: params[4],
      target_year: params[5],
      created_by: params[6],
      created_at: new Date().toISOString()
    };
    fallbackStore.alerts.push(newAlert);
    return { insertId: newAlert.id };
  }

  // INSERT INTO alert_delivery
  if (s.startsWith('INSERT INTO alert_delivery')) {
    const alertId = parseInt(params[0], 10);
    const userId = parseInt(params[1], 10);
    const status = params[2] || 'PENDING';
    const existing = fallbackStore.alert_delivery.find(d => d.alert_id == alertId && d.user_id == userId);
    if (!existing) {
      const rec = {
        id: fallbackStore.nextId.alert_delivery++,
        alert_id: alertId,
        user_id: userId,
        status,
        delivered_at: status === 'DELIVERED' ? new Date().toISOString() : null,
        acknowledged_at: null,
        created_at: new Date().toISOString()
      };
      fallbackStore.alert_delivery.push(rec);
    }
    return { affectedRows: 1 };
  }

  // UPDATE alert_delivery
  if (s.startsWith('UPDATE alert_delivery')) {
    const statusVal = s.includes("status = 'DELIVERED'") ? 'DELIVERED' : (s.includes("status = 'ACKNOWLEDGED'") ? 'ACKNOWLEDGED' : params[0]);
    let alertId = parseInt(params[params.length - 2], 10);
    let userId = parseInt(params[params.length - 1], 10);
    const rec = fallbackStore.alert_delivery.find(d => d.alert_id == alertId && d.user_id == userId);
    if (rec) {
      rec.status = statusVal;
      if (statusVal === 'DELIVERED' && !rec.delivered_at) rec.delivered_at = new Date().toISOString();
      if (statusVal === 'ACKNOWLEDGED') rec.acknowledged_at = new Date().toISOString();
    }
    return { affectedRows: 1 };
  }

  // SELECT alert_delivery for a student user feed (JOIN alerts a ON ad.alert_id = a.id)
  if (s.includes('JOIN alerts a ON ad.alert_id = a.id') && s.includes('WHERE ad.user_id =')) {
    const userId = parseInt(params[0], 10);
    const list = fallbackStore.alert_delivery.filter(d => d.user_id == userId);
    return list.map(d => {
      const a = fallbackStore.alerts.find(x => x.id == d.alert_id) || {};
      return {
        ...d,
        alert_id: a.id,
        title: a.title,
        message: a.message,
        priority: a.priority,
        target_type: a.target_type,
        target_dept: a.target_dept,
        target_year: a.target_year,
        created_at: a.created_at
      };
    });
  }

  // SELECT alert_delivery breakdown for admin status audit (JOIN users u ON ad.user_id = u.id)
  if (s.includes('JOIN users u ON ad.user_id = u.id') && s.includes('WHERE ad.alert_id =')) {
    const alertId = parseInt(params[0], 10);
    const list = fallbackStore.alert_delivery.filter(d => d.alert_id == alertId);
    return list.map(d => {
      const u = fallbackStore.users.find(x => x.id == d.user_id) || {};
      const isOnline = fallbackStore.connections.some(c => c.user_id == d.user_id && c.status === 'ACTIVE');
      return {
        ...d,
        username: u.username,
        name: u.name,
        department: u.department,
        year: u.year,
        is_online: isOnline ? 1 : 0
      };
    });
  }

  // SELECT alert_delivery for single user ack check (FROM alert_delivery WHERE alert_id = ? AND user_id = ?)
  if (s.includes('FROM alert_delivery') && s.includes('alert_id = ? AND user_id = ?')) {
    const alertId = parseInt(params[0], 10);
    const userId = parseInt(params[1], 10);
    const list = fallbackStore.alert_delivery.filter(d => d.alert_id == alertId && d.user_id == userId);
    return list;
  }

  // SELECT single alert by ID
  if (s.includes('FROM alerts') && s.includes('WHERE id =')) {
    const id = parseInt(params[0], 10);
    const a = fallbackStore.alerts.find(x => x.id == id);
    return a ? [a] : [];
  }

  // SELECT alerts summary for Admin
  if (s.includes('FROM alerts')) {
    return fallbackStore.alerts.map(a => {
      const del = fallbackStore.alert_delivery.filter(d => d.alert_id == a.id);
      return {
        ...a,
        creator_name: 'System Administrator',
        targeted_count: del.length,
        delivered_count: del.filter(d => d.status === 'DELIVERED' || d.status === 'ACKNOWLEDGED').length,
        acknowledged_count: del.filter(d => d.status === 'ACKNOWLEDGED').length,
        pending_count: del.filter(d => d.status === 'PENDING').length
      };
    }).reverse();
  }

  // INSERT INTO connections
  if (s.startsWith('INSERT INTO connections')) {
    const conn = {
      id: fallbackStore.nextId.connections++,
      user_id: parseInt(params[0], 10),
      socket_id: params[1],
      ip_address: params[2],
      port: parseInt(params[3], 10),
      status: 'ACTIVE',
      connected_at: new Date().toISOString(),
      disconnected_at: null
    };
    fallbackStore.connections.push(conn);
    return { insertId: conn.id };
  }

  // UPDATE connections SET status = 'CLOSED'
  if (s.startsWith('UPDATE connections SET status = \'CLOSED\'')) {
    const socketId = params[0];
    const conn = fallbackStore.connections.find(c => c.socket_id === socketId && c.status === 'ACTIVE');
    if (conn) {
      conn.status = 'CLOSED';
      conn.disconnected_at = new Date().toISOString();
    }
    return { affectedRows: 1 };
  }

  // SELECT active connections
  if (s.includes('FROM connections')) {
    const active = fallbackStore.connections.filter(c => c.status === 'ACTIVE');
    return active.map(c => {
      const u = fallbackStore.users.find(x => x.id == c.user_id) || {};
      return {
        ...c,
        username: u.username,
        name: u.name,
        role: u.role,
        department: u.department,
        year: u.year
      };
    });
  }

  return [];
}

module.exports = {
  initDb,
  query,
  isUsingFallback: () => useFallbackStore
};
