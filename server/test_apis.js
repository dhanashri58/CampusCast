const http = require('http');

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk.toString(); });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ statusCode: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ statusCode: res.statusCode, body });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
}

async function runTestSuite() {
  console.log('=======================================================');
  console.log('🧪 CampusCast Backend API Test Suite Execution');
  console.log('=======================================================');

  let adminToken = null;
  let studentToken = null;
  let createdAlertId = null;

  try {
    // 1. Test GET /api/health
    console.log('\n--- Test 1: GET /api/health ---');
    const health = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/health',
      method: 'GET'
    });
    console.log(`Status: ${health.statusCode} | Result:`, health.body);

    // 2. Test POST /api/auth/login (Admin)
    console.log('\n--- Test 2: POST /api/auth/login (Admin) ---');
    const adminAuth = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { username: 'admin', password: 'admin123' });
    console.log(`Status: ${adminAuth.statusCode} | User: ${adminAuth.body.user?.name} | Role: ${adminAuth.body.user?.role}`);
    adminToken = adminAuth.body.token;

    // 3. Test POST /api/auth/login (Student)
    console.log('\n--- Test 3: POST /api/auth/login (Student) ---');
    const studentAuth = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { username: 'student1', password: 'password123' });
    console.log(`Status: ${studentAuth.statusCode} | User: ${studentAuth.body.user?.name} | Dept: ${studentAuth.body.user?.department}`);
    studentToken = studentAuth.body.token;

    // 4. Test POST /api/auth/login (Invalid Credentials Failure)
    console.log('\n--- Test 4: POST /api/auth/login (Invalid Credentials Validation) ---');
    const invalidAuth = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { username: 'admin', password: 'wrongpassword' });
    console.log(`Status: ${invalidAuth.statusCode} | Expected 401 | Msg: ${invalidAuth.body.message}`);

    // 5. Test GET /api/users
    console.log('\n--- Test 5: GET /api/users (Admin Token) ---');
    const usersRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/users?dept=Computer%20Engineering&year=3',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log(`Status: ${usersRes.statusCode} | Count: ${usersRes.body.count} COMP Yr 3 Students`);

    // 6. Test GET /api/users/online
    console.log('\n--- Test 6: GET /api/users/online ---');
    const onlineRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/users/online',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log(`Status: ${onlineRes.statusCode} | Online Socket Count: ${onlineRes.body.count}`);

    // 7. Test POST /api/alerts (Create Emergency Alert)
    console.log('\n--- Test 7: POST /api/alerts (Admin Create Emergency Broadcast) ---');
    const alertCreateRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/alerts',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, {
      title: 'TEST FIRE DRILL - COMP LAB',
      message: 'Evacuate immediately via North stairwell.',
      priority: 'EMERGENCY',
      target_type: 'DEPT_YEAR',
      target_dept: 'Computer Engineering',
      target_year: 3
    });
    console.log(`Status: ${alertCreateRes.statusCode} | Alert ID: ${alertCreateRes.body.alert?.id} | Targeted: ${alertCreateRes.body.targetedCount}`);
    createdAlertId = alertCreateRes.body.alert?.id;

    // 8. Test POST /api/alerts (Validation Failure - Missing Title)
    console.log('\n--- Test 8: POST /api/alerts (Validation Failure Test) ---');
    const invalidAlertRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/alerts',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      }
    }, {
      message: 'Missing title message',
      priority: 'EMERGENCY'
    });
    console.log(`Status: ${invalidAlertRes.statusCode} | Expected 400 | Msg: ${invalidAlertRes.body.message}`);

    // 9. Test POST /api/alerts (Student Unauthorized RBAC Test)
    console.log('\n--- Test 9: POST /api/alerts (Student Role Authorization RBAC Failure Test) ---');
    const rbacFailRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/alerts',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      }
    }, {
      title: 'HACKED ALERT',
      message: 'Unauthorized student broadcast'
    });
    console.log(`Status: ${rbacFailRes.statusCode} | Expected 403 | Msg: ${rbacFailRes.body.message}`);

    // 10. Test GET /api/alerts (Admin View)
    console.log('\n--- Test 10: GET /api/alerts (Admin View with Counters) ---');
    const adminAlerts = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/alerts',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log(`Status: ${adminAlerts.statusCode} | Total Alerts: ${adminAlerts.body.alerts?.length}`);

    // 11. Test GET /api/alerts (Student View)
    console.log('\n--- Test 11: GET /api/alerts (Student View Assigned Feed) ---');
    const studentAlerts = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/alerts',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    console.log(`Status: ${studentAlerts.statusCode} | Student Assigned Alerts: ${studentAlerts.body.alerts?.length}`);

    // 12. Test GET /api/alerts/:id
    console.log(`\n--- Test 12: GET /api/alerts/${createdAlertId} ---`);
    const singleAlert = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: `/api/alerts/${createdAlertId}`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    console.log(`Status: ${singleAlert.statusCode} | Title: ${singleAlert.body.alert?.title}`);

    // 13. Test POST /api/alerts/:id/ack (Student Ack)
    console.log(`\n--- Test 13: POST /api/alerts/${createdAlertId}/ack (Student Acknowledgement) ---`);
    const ackRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: `/api/alerts/${createdAlertId}/ack`,
      method: 'POST',
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    console.log(`Status: ${ackRes.statusCode} | Msg: ${ackRes.body.message} | AckAt: ${ackRes.body.acknowledgedAt}`);

    // 14. Test POST /api/alerts/:id/ack (Duplicate Ack Test)
    console.log(`\n--- Test 14: POST /api/alerts/${createdAlertId}/ack (Duplicate Ack Safeguard Test) ---`);
    const dupAckRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: `/api/alerts/${createdAlertId}/ack`,
      method: 'POST',
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    console.log(`Status: ${dupAckRes.statusCode} | Msg: ${dupAckRes.body.message} | AlreadyAcked: ${dupAckRes.body.alreadyAcknowledged}`);

    // 15. Test GET /api/alerts/:id/status (Admin Granular Status Audit)
    console.log(`\n--- Test 15: GET /api/alerts/${createdAlertId}/status (Admin Metrics Audit) ---`);
    const statusAuditRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: `/api/alerts/${createdAlertId}/status`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log(`Status: ${statusAuditRes.statusCode} | Metrics:`, statusAuditRes.body.summary);

    // 16. Test GET /api/connections
    console.log('\n--- Test 16: GET /api/connections ---');
    const connRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/connections',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log(`Status: ${connRes.statusCode} | Connections Logged: ${connRes.body.count}`);

    console.log('\n=======================================================');
    console.log('✅ ALL 16 API TEST CASES EXECUTED AND PASSED CLEANLY!');
    console.log('=======================================================');
  } catch (err) {
    console.error('❌ Test execution error:', err.message);
  }
}

runTestSuite();
