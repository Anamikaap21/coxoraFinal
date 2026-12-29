/**
 * Coxora Estate — Smoke & Security Test Suite
 * Run while MongoDB is running: npm test
 */
const http = require('http');
const app = require('../app');

const runRequest = (server, method, path, headers = {}) =>
  new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body }));
      }
    );
    req.on('error', reject);
    req.end();
  });

const assert = (cond, msg) => {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`PASS: ${msg}`);
};

const run = async () => {
  const server = app.listen(0);
  try {
    const health = await runRequest(server, 'GET', '/api/health');
    assert(health.status === 200, 'GET /api/health returns 200');

    const adminDashboard = await runRequest(server, 'GET', '/api/admin/dashboard');
    assert(adminDashboard.status === 401, 'Unauthenticated GET /api/admin/dashboard returns 401');

    const adminUsers = await runRequest(server, 'GET', '/api/admin/users');
    assert(adminUsers.status === 401, 'Unauthenticated GET /api/admin/users returns 401');

    const privateDoc = await runRequest(server, 'GET', '/uploads/private-documents/secret.pdf');
    assert(privateDoc.status === 403, 'Direct static access to /uploads/private-documents/* returns 403');

    const me = await runRequest(server, 'GET', '/api/auth/me');
    assert(me.status === 401, 'Unauthenticated GET /api/auth/me returns 401');

    const adminMe = await runRequest(server, 'GET', '/api/auth/admin/me');
    assert(adminMe.status === 401, 'Unauthenticated GET /api/auth/admin/me returns 401');

    const myListings = await runRequest(server, 'GET', '/api/properties/my-listings');
    assert(myListings.status === 401, 'Unauthenticated GET /api/properties/my-listings returns 401');

    console.log('\nAll security smoke tests passed.');
  } finally {
    server.close();
  }
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
