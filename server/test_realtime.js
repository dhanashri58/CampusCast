const http = require('http');
const crypto = require('crypto');

function makeHttpRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk.toString(); });
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(body) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, body });
        }
      });
    });
    req.on('error', err => reject(err));
    if (postData) req.write(JSON.stringify(postData));
    req.end();
  });
}

function encodeFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;

  if (len <= 125) {
    header = Buffer.alloc(6);
    header[0] = 0x81; // FIN + text frame
    header[1] = 0x80 | len; // Mask bit set
  } else {
    header = Buffer.alloc(8);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  }

  const maskKey = crypto.randomBytes(4);
  maskKey.copy(header, header.length - 4);

  const maskedPayload = Buffer.alloc(len);
  for (let i = 0; i < len; i++) {
    maskedPayload[i] = payload[i] ^ maskKey[i % 4];
  }

  return Buffer.concat([header, maskedPayload]);
}

function decodeFrame(buffer) {
  if (buffer.length < 2) return null;
  const secondByte = buffer[1];
  const isMasked = (secondByte & 0x80) === 0x80;
  let length = secondByte & 0x7f;
  let offset = 2;

  if (length === 126) {
    if (buffer.length < 4) return null;
    length = buffer.readUInt16BE(2);
    offset = 4;
  }

  if (isMasked) {
    if (buffer.length < offset + 4 + length) return null;
    const mask = buffer.slice(offset, offset + 4);
    offset += 4;
    const payload = buffer.slice(offset, offset + length);
    for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
    return payload.toString('utf8');
  } else {
    if (buffer.length < offset + length) return null;
    return buffer.slice(offset, offset + length).toString('utf8');
  }
}

function connectStudentSocket(studentUser, studentPass) {
  return new Promise((resolve, reject) => {
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/socket.io/?EIO=4&transport=websocket',
      headers: {
        'Connection': 'Upgrade',
        'Upgrade': 'websocket',
        'Sec-WebSocket-Key': key,
        'Sec-WebSocket-Version': '13'
      }
    });

    req.on('upgrade', (res, socket, upgradeHead) => {
      const client = {
        socket,
        messages: [],
        meta: null,
        send: (msgObj) => {
          socket.write(encodeFrame(JSON.stringify(msgObj)));
        },
        close: () => socket.destroy()
      };

      socket.on('data', (chunk) => {
        const decoded = decodeFrame(chunk);
        if (decoded) {
          try {
            const parsed = JSON.parse(decoded);
            client.messages.push(parsed);
            if (parsed.type === 'AUTHENTICATED') {
              client.meta = parsed;
            }
          } catch (e) {}
        }
      });

      // Login & authenticate user over WS
      makeHttpRequest({
        hostname: 'localhost',
        port: 5000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }, { username: studentUser, password: studentPass }).then(loginRes => {
        client.user = loginRes.body.user;
        client.token = loginRes.body.token;
        client.send({ type: 'AUTHENTICATE', token: loginRes.body.token, user: loginRes.body.user });
        setTimeout(() => resolve(client), 300);
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function runRealtimeTest() {
  console.log('=======================================================');
  console.log('⚡ CampusCast Real-Time WebSocket/TCP Multi-Client Test');
  console.log('=======================================================');

  try {
    // 1. Admin Login
    console.log('\n--- Step 1: Admin Login ---');
    const adminAuth = await makeHttpRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { username: 'admin', password: 'admin123' });
    const adminToken = adminAuth.body.token;
    console.log(`✅ Admin logged in. Token generated.`);

    // 2. Connect 3 Simultaneous Student Sockets
    console.log('\n--- Step 2: Connecting 3 Simultaneous Student TCP Sockets ---');
    const clientA = await connectStudentSocket('student1', 'password123'); // COMP Yr 3
    const clientB = await connectStudentSocket('student2', 'password123'); // COMP Yr 3
    const clientC = await connectStudentSocket('student5', 'password123'); // IT Yr 3

    console.log(`🔌 Student 1 (COMP Yr 3) Connected: Socket ${clientA.meta?.socketId} on IP ${clientA.meta?.ip}:${clientA.meta?.port}`);
    console.log(`🔌 Student 2 (COMP Yr 3) Connected: Socket ${clientB.meta?.socketId} on IP ${clientB.meta?.ip}:${clientB.meta?.port}`);
    console.log(`🔌 Student 5 (IT Dept Yr 3) Connected: Socket ${clientC.meta?.socketId} on IP ${clientC.meta?.ip}:${clientC.meta?.port}`);

    // 3. Admin Broadcasts Alert Targeting COMP Dept Year 3
    console.log('\n--- Step 3: Admin Broadcasts Alert targeting COMP Dept Year 3 ---');
    const alertRes = await makeHttpRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/alerts',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, {
      title: 'CN PRACTICAL POSTPONED',
      message: 'Tomorrows practical is postponed due to lab maintenance.',
      priority: 'EMERGENCY',
      target_type: 'DEPT_YEAR',
      target_dept: 'Computer Engineering',
      target_year: 3
    });

    const alertId = alertRes.body.alert.id;
    console.log(`📡 Alert #${alertId} broadcasted via POST /api/alerts. Targeted: ${alertRes.body.targetedCount} student(s)`);

    // Wait 500ms for WS message delivery
    await new Promise(r => setTimeout(r, 500));

    // 4. Verify Real-Time Push Message Delivery
    console.log('\n--- Step 4: Verifying Real-Time WebSocket Message Delivery ---');
    const msgA = clientA.messages.find(m => m.type === 'NEW_ALERT');
    const msgB = clientB.messages.find(m => m.type === 'NEW_ALERT');
    const msgC = clientC.messages.find(m => m.type === 'NEW_ALERT');

    console.log(`📩 Student 1 (Targeted COMP): ${msgA ? 'RECEIVED NEW_ALERT ("' + msgA.title + '")' : 'MISSED'}`);
    console.log(`📩 Student 2 (Targeted COMP): ${msgB ? 'RECEIVED NEW_ALERT ("' + msgB.title + '")' : 'MISSED'}`);
    console.log(`📩 Student 5 (Non-Targeted IT): ${msgC ? 'RECEIVED (Target Error!)' : 'NOT RECEIVED (Target Filter Correct!)'}`);

    // 5. Student 1 Sends ALERT_ACKNOWLEDGED Over WebSocket
    console.log('\n--- Step 5: Student 1 Sends ALERT_ACKNOWLEDGED over WebSocket ---');
    clientA.send({
      type: 'ALERT_ACKNOWLEDGED',
      alertId: alertId
    });

    await new Promise(r => setTimeout(r, 500));

    // 6. Admin Checks Real-Time Metrics Audit
    console.log('\n--- Step 6: Admin Queries GET /api/alerts/:id/status ---');
    const statusAudit = await makeHttpRequest({
      hostname: 'localhost',
      port: 5000,
      path: `/api/alerts/${alertId}/status`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });

    console.log('📊 Live Audit Metrics:', statusAudit.body.summary);

    // 7. Student 1 Gracefully Disconnects
    console.log('\n--- Step 7: Student 1 Socket Disconnects ---');
    clientA.close();
    await new Promise(r => setTimeout(r, 300));

    clientB.close();
    clientC.close();

    console.log('\n=======================================================');
    console.log('✅ MULTI-CLIENT REAL-TIME WEBSOCKET/TCP TEST COMPLETED!');
    console.log('=======================================================');
  } catch (err) {
    console.error('❌ Realtime test error:', err);
  }
}

runRealtimeTest();
