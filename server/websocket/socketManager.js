const crypto = require('crypto');
const db = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

let socketManagerInstance = null;

class SocketManager {
  constructor(server) {
    this.server = server;




    //Active Sockets Map
    this.activeSockets = new Map(); // socketId -> wsObj
    this.socketCounter = 1;

    this.init();
    socketManagerInstance = this;
  }

  init() {
    console.log('⚡ [SOCKET ENGINE] WebSocket Real-Time Manager active on TCP HTTP server.');









//HTTP Upgrade Listener
    this.server.on('upgrade', (req, socket, head) => {
      const secKey = req.headers['sec-websocket-key'];
      if (!secKey) {
        socket.destroy();
        return;
      }



//RFC 6455 Handshake 3. Protocol Upgrade / RFC 6455 Handshake (Session/Application Layer)
      // Compute WebSocket Accept Key (RFC 6455 Handshake)
      const acceptKey = crypto
        .createHash('sha1')
        .update(secKey + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64');

      const headers = [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${acceptKey}`,
        '\r\n'
      ];

      socket.write(headers.join('\r\n'));





      // ephemeral port 2. Ephemeral Ports & Socket 4-Tuple (Transport Layer)


      const socketId = `sock_${Date.now()}_${this.socketCounter++}`;
      let ip = socket.remoteAddress || req.headers['x-forwarded-for'] || '127.0.0.1';
      if (ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
      const port = socket.remotePort || Math.floor(10000 + Math.random() * 55000);

      const wsObj = {
        socketId,
        socket,
        readyState: 1, // OPEN
        clientMeta: {
          socketId,
          ip,
          port,
          userId: null,
          username: null,
          name: null,
          role: null,
          department: null,
          year: null,
          connectedAt: new Date().toISOString()
        }
      };

      console.log(`🔌 [CONNECTION ESTABLISHED] Raw TCP Socket opened from IP: ${ip}:${port} | ID: ${socketId}`);

      socket.on('data', async (buffer) => {
        const frame = this.decodeFrame(buffer);
        if (!frame) return;

        if (frame.opcode === 0x8) {









          // RFC 6455 Close Frame from client
          wsObj.readyState = 3;
          if (!socket.destroyed && socket.writable) {
            try { socket.write(Buffer.from([0x88, 0x00])); } catch (e) {}
          }
          socket.destroy();
          await this.handleDisconnect(wsObj);
          return;
        }

        if (frame.opcode === 0x9) {
          // RFC 6455 Ping frame -> respond with Pong (opcode 0xA)
          if (!socket.destroyed && socket.writable) {
            try { socket.write(Buffer.from([0x8A, 0x00])); } catch (e) {}
          }
          return;
        }

        if (frame.opcode === 0x1 && frame.text) {
          try {
            const parsed = JSON.parse(frame.text);
            this.handleMessage(wsObj, parsed);
          } catch (e) {
            // Ignore malformed frames
          }
        }
      });

      socket.on('end', async () => {
        wsObj.readyState = 3;
        socket.destroy();
        await this.handleDisconnect(wsObj);
      });

      socket.on('close', async () => {
        wsObj.readyState = 3;
        await this.handleDisconnect(wsObj);
      });

      socket.on('error', () => {
        wsObj.readyState = 3;
        this.handleDisconnect(wsObj);
      });
    });
  }







//Raw Frame Decoding
  decodeFrame(buffer) {
    if (buffer.length < 2) return null;
    const firstByte = buffer[0];
    const opcode = firstByte & 0x0f;
    const secondByte = buffer[1];
    const isMasked = (secondByte & 0x80) === 0x80;
    let length = secondByte & 0x7f;
    let offset = 2;

    if (opcode === 0x8) {
      return { opcode: 0x8 }; // Close frame
    }
    if (opcode === 0x9) {
      return { opcode: 0x9 }; // Ping frame
    }

    if (length === 126) {
      if (buffer.length < 4) return null;
      length = buffer.readUInt16BE(2);
      offset = 4;
    } else if (length === 127) {
      if (buffer.length < 10) return null;
      length = Number(buffer.readBigUInt64BE(2));
      offset = 10;
    }

    if (isMasked) {
      if (buffer.length < offset + 4 + length) return null;
      const mask = buffer.slice(offset, offset + 4);
      offset += 4;
      const payload = buffer.slice(offset, offset + length);
      for (let i = 0; i < payload.length; i++) {








// 4. Bitwise XOR Masking / Frame Decoding (Data Framing)
        payload[i] ^= mask[i % 4];
      }
      return { opcode, text: payload.toString('utf8') };
    } else {
      if (buffer.length < offset + length) return null;
      return { opcode, text: buffer.slice(offset, offset + length).toString('utf8') };
    }
  }

//Frame Encoding
  encodeFrame(text) {
    const payload = Buffer.from(text, 'utf8');
    const len = payload.length;
    let header;

    if (len <= 125) {
      header = Buffer.alloc(2);
      header[0] = 0x81;
      header[1] = len;
    } else if (len <= 65535) {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81;
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }

    return Buffer.concat([header, payload]);
  }

  sendToSocket(wsObj, type, payloadData = {}) {
    if (wsObj && wsObj.socket && !wsObj.socket.destroyed && wsObj.socket.writable && wsObj.readyState === 1) {
      const framePayload = JSON.stringify({ type, ...payloadData });
      try {
        const writeOk = wsObj.socket.write(this.encodeFrame(framePayload));
        return writeOk !== false;
      } catch (e) {
        wsObj.readyState = 3;
        this.handleDisconnect(wsObj);
        return false;
      }
    }
    return false;
  }

  async handleMessage(wsObj, data) {
    const { type, token, user, alertId } = data;

    switch (type) {
      case 'AUTHENTICATE':
      case 'REGISTER':
      case 'register':
        // Identity must be established via a cryptographically signed JWT.
        // A raw user object sent by the client is never trusted — any WS
        // client could fabricate an arbitrary identity without a token.
        if (token) {
          const verifiedUser = verifyToken(token);
          if (verifiedUser) {
            await this.associateUser(wsObj, verifiedUser);
          } else {
            // Token present but invalid/expired — close the socket
            console.warn(`⚠️  [AUTH REJECTED] Invalid/expired token from socket ${wsObj.socketId}. Closing.`);
            wsObj.socket.destroy();
          }
        }
        // If no token is provided the connection remains unauthenticated.
        // It will not receive any alerts and will be silently ignored.
        break;

      case 'ALERT_ACKNOWLEDGED':
      case 'ACKNOWLEDGE':
      case 'acknowledge':
        if (alertId && wsObj.clientMeta.userId) {
          await this.processAckFromSocket(wsObj, alertId, wsObj.clientMeta.userId);
        }
        break;

      case 'PING':
      case 'ping':
        this.sendToSocket(wsObj, 'PONG', { timestamp: Date.now() });
        break;

      default:
        break;
    }
  }

  async associateUser(wsObj, userPayload) {
    if (!userPayload || !userPayload.id) return;

    wsObj.clientMeta.userId = userPayload.id;
    wsObj.clientMeta.username = userPayload.username;
    wsObj.clientMeta.name = userPayload.name;
    wsObj.clientMeta.role = userPayload.role;
    wsObj.clientMeta.department = userPayload.department;
    wsObj.clientMeta.year = userPayload.year;

    this.activeSockets.set(wsObj.socketId, wsObj);

    // Save active socket connection into DB connections table
    try {
      await db.query(
        `INSERT INTO connections (user_id, socket_id, ip_address, port, status) VALUES (?, ?, ?, ?, 'ACTIVE')`,
        [userPayload.id, wsObj.socketId, wsObj.clientMeta.ip, wsObj.clientMeta.port]
      );
    } catch (err) {
      console.error('Error recording connection log:', err.message);
    }

    console.log(`👤 [AUTHENTICATION ASSOCIATED] User: ${userPayload.username} (${userPayload.role}) | Socket: ${wsObj.socketId} | IP: ${wsObj.clientMeta.ip}:${wsObj.clientMeta.port}`);

    // Confirm association to client
    this.sendToSocket(wsObj, 'AUTHENTICATED', {
      socketId: wsObj.socketId,
      ip: wsObj.clientMeta.ip,
      port: wsObj.clientMeta.port,
      user: userPayload
    });

    // Notify all Admin clients about new user online state
    this.broadcastToAdmins('USER_ONLINE', {
      userId: userPayload.id,
      username: userPayload.username,
      name: userPayload.name,
      role: userPayload.role,
      department: userPayload.department,
      year: userPayload.year,
      ip: wsObj.clientMeta.ip,
      port: wsObj.clientMeta.port,
      socketId: wsObj.socketId,
      connectedAt: wsObj.clientMeta.connectedAt
    });

    // Deliver any pending alerts that were broadcast while this student was offline
    if (userPayload.role === 'STUDENT') {
      try {
        const userDeliveries = await db.query(
          `SELECT a.*, ad.status as delivery_status FROM alert_delivery ad 
           JOIN alerts a ON ad.alert_id = a.id 
           WHERE ad.user_id = ? AND ad.status = 'PENDING'`,
          [userPayload.id]
        );

        const pendingAlerts = (userDeliveries || []).filter(d => (d.delivery_status || d.status) === 'PENDING');

        for (const alert of pendingAlerts) {
          const alertId = alert.alert_id || alert.id;
          // Send structured JSON message: NEW_ALERT
          const delivered = this.sendToSocket(wsObj, 'NEW_ALERT', {
            alertId: alertId,
            title: alert.title,
            message: alert.message,
            priority: alert.priority,
            targetType: alert.target_type,
            targetDept: alert.target_dept,
            targetYear: alert.target_year,
            createdAt: alert.created_at
          });

          if (delivered) {
            // Transition delivery status from PENDING to DELIVERED only when the write was accepted
            await db.query(
              `UPDATE alert_delivery SET status = 'DELIVERED', delivered_at = CURRENT_TIMESTAMP 
               WHERE alert_id = ? AND user_id = ? AND status = 'PENDING'`,
              [alertId, userPayload.id]
            );
            console.log(`📦 [OFFLINE DELIVERY COMPLETED] Alert #${alertId} delivered to reconnected Student #${userPayload.id} (${userPayload.username})`);
          } else {
            // Write failed — leave the row PENDING so the next reconnect will retry
            console.warn(`⚠️  [OFFLINE DELIVERY FAILED] sendToSocket() returned false for Alert #${alertId} to Student #${userPayload.id}. Status remains PENDING.`);
          }
        }
      } catch (err) {
        console.error('Error delivering pending alerts on connect:', err.message);
      }
    }
  }

  async handleDisconnect(wsObj) {
    if (!wsObj || !wsObj.socketId) return;
    if (wsObj.isDisconnected) return; // Prevent duplicate teardown execution
    wsObj.isDisconnected = true;
    wsObj.readyState = 3;

    const meta = wsObj.clientMeta;
    this.activeSockets.delete(wsObj.socketId);

    if (meta.userId) {
      try {
        await db.query(
          `UPDATE connections SET status = 'CLOSED', disconnected_at = CURRENT_TIMESTAMP WHERE socket_id = ?`,
          [wsObj.socketId]
        );
      } catch (err) {
        console.error('Error logging disconnect:', err.message);
      }

      let remaining = 0;
      for (const [, socket] of this.activeSockets) {
        if (socket.clientMeta.userId === meta.userId) remaining++;
      }

      if (remaining === 0) {
        this.broadcastToAdmins('USER_OFFLINE', {
          userId: meta.userId,
          username: meta.username,
          socketId: wsObj.socketId,
          disconnectedAt: new Date().toISOString()
        });
      }
    }

    console.log(`🔴 [CONNECTION CLOSED] Socket: ${wsObj.socketId} | User: ${meta.username || 'Unauthenticated'} | IP: ${meta.ip}:${meta.port}`);
  }

  async broadcastNewAlert(alertData, targetedUserIds) {
    const targetedSet = new Set(targetedUserIds);
    let sentCount = 0;

    for (const [, wsObj] of this.activeSockets) {
      if (wsObj.readyState === 1 && !wsObj.socket.destroyed && wsObj.socket.writable) {
        if (wsObj.clientMeta.role === 'ADMIN' || (wsObj.clientMeta.userId && targetedSet.has(wsObj.clientMeta.userId))) {
          
          // Send structured JSON message: NEW_ALERT
          const delivered = this.sendToSocket(wsObj, 'NEW_ALERT', {
            alertId: alertData.id,
            title: alertData.title,
            message: alertData.message,
            priority: alertData.priority,
            targetType: alertData.target_type,
            targetDept: alertData.target_dept,
            targetYear: alertData.target_year,
            createdAt: alertData.created_at
          });

          if (delivered) {
            sentCount++;

            // Server-side delivery tracking: update alert_delivery status to DELIVERED only if write succeeded
            if (wsObj.clientMeta.role === 'STUDENT' && wsObj.clientMeta.userId) {
              try {
                await db.query(
                  `UPDATE alert_delivery SET status = 'DELIVERED', delivered_at = CURRENT_TIMESTAMP 
                   WHERE alert_id = ? AND user_id = ? AND status = 'PENDING'`,
                  [alertData.id, wsObj.clientMeta.userId]
                );
                console.log(`📦 [DELIVERY RECORDED] Alert #${alertData.id} status updated to DELIVERED for Student #${wsObj.clientMeta.userId} (${wsObj.clientMeta.username})`);
              } catch (e) {
                console.error('Error updating delivery status:', e.message);
              }
            }
          }
        }
      }
    }

    console.log(`📡 [ALERT SENT] Alert #${alertData.id} "${alertData.title}" pushed over TCP to ${sentCount} connected socket(s)`);
  }

  async processAckFromSocket(wsObj, alertId, userId) {
    try {
      await db.query(
        `UPDATE alert_delivery SET status = 'ACKNOWLEDGED', acknowledged_at = CURRENT_TIMESTAMP WHERE alert_id = ? AND user_id = ?`,
        [alertId, userId]
      );
      console.log(`✅ [ACKNOWLEDGEMENT RECEIVED] Alert #${alertId} acknowledged by Student #${userId} (${wsObj.clientMeta.username})`);
      await this.handleAcknowledgement(alertId, userId, wsObj.clientMeta.name || wsObj.clientMeta.username);
    } catch (err) {
      console.error('Error processing socket ack:', err.message);
    }
  }

  async handleAcknowledgement(alertId, userId, userName) {
    try {
      const deliveries = await db.query(
        `SELECT ad.*, u.username, u.name, u.department, u.year FROM alert_delivery ad JOIN users u ON ad.user_id = u.id WHERE ad.alert_id = ?`,
        [alertId]
      );

      const targeted = deliveries.length;
      const acknowledged = deliveries.filter(d => d.status === 'ACKNOWLEDGED').length;
      const delivered = deliveries.filter(d => d.status === 'DELIVERED' || d.status === 'ACKNOWLEDGED').length;
      const pending = deliveries.filter(d => d.status === 'PENDING').length;

      const ackPayload = {
        alertId,
        userId,
        userName,
        acknowledgedAt: new Date().toISOString(),
        summary: { targeted, delivered, acknowledged, pending }
      };

      this.broadcastToAdmins('ACKNOWLEDGEMENT_UPDATE', ackPayload);

      for (const [, wsObj] of this.activeSockets) {
        if (wsObj.clientMeta.userId === userId && wsObj.readyState === 1) {
          this.sendToSocket(wsObj, 'ALERT_ACK_CONFIRMED', { alertId, status: 'ACKNOWLEDGED' });
        }
      }
    } catch (err) {
      console.error('Error handling ack update:', err.message);
    }
  }

  broadcastToAdmins(type, data) {
    for (const [, wsObj] of this.activeSockets) {
      if (wsObj.clientMeta.role === 'ADMIN' && wsObj.readyState === 1) {
        this.sendToSocket(wsObj, type, data);
      }
    }
  }
}

function initSocketManager(server) {
  return new SocketManager(server);
}

function getSocketManager() {
  return socketManagerInstance;
}

module.exports = {
  initSocketManager,
  getSocketManager
};
