import test from 'node:test';
import assert from 'node:assert/strict';
import session from 'express-session';
import { once } from 'node:events';
import bcrypt from 'bcrypt';

import { createApp } from '../app.js';
import { pool } from '../config/database.js';

async function startTestServer(t) {
  // Prevent accidental real database operations.
  t.mock.method(pool, 'query', async () => {
    throw new Error('Unexpected database query');
  });

  t.mock.method(pool, 'connect', async () => {
    throw new Error('Unexpected database connection');
  });

  const app = createApp({
    sessionStore: new session.MemoryStore(),
    sessionSecret: 'fitmap-isolated-integration-test-secret',
    secureCookies: false
  });

  const server = app.listen(0, '127.0.0.1');

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  });

  await once(server, 'listening');

  return `http://127.0.0.1:${server.address().port}`;
}

test('HTTP: API root is accessible', async (t) => {
  const base = await startTestServer(t);
  const response = await fetch(base);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /FitMap API is running/);
});

test('HTTP: security headers are present', async (t) => {
  const base = await startTestServer(t);
  const response = await fetch(`${base}/api/auth/me`);

  assert.equal(response.status, 401);
  assert.equal(
    response.headers.get('x-content-type-options'),
    'nosniff'
  );
  assert.equal(
    response.headers.get('x-frame-options'),
    'DENY'
  );
  assert.equal(
    response.headers.get('referrer-policy'),
    'no-referrer'
  );
  assert.equal(
    response.headers.get('cache-control'),
    'no-store'
  );
  assert.equal(
    response.headers.get('x-powered-by'),
    null
  );
});

const protectedEndpoints = [
  '/api/auth/me',
  '/api/users',
  '/api/users/5',
  '/api/maintenance-requests',
  '/api/maintenance-requests/1',
  '/api/trainer-bookings',
  '/api/reports/commissions',
  '/api/reports/promotions',
  '/api/reports/plan-tiers',
  '/api/reports/equipment-demand',
  '/api/reports/gyms-export'
];

for (const endpoint of protectedEndpoints) {
  test(`HTTP: unauthenticated GET ${endpoint} returns 401`,
    async (t) => {
      const base = await startTestServer(t);
      const response = await fetch(`${base}${endpoint}`);

      assert.equal(response.status, 401);
      assert.equal(response.headers.get('set-cookie'), null);
      await response.json();
    }
  );
}

const protectedWrites = [
  ['POST', '/api/reviews'],
  ['PATCH', '/api/reviews/5/1'],
  ['DELETE', '/api/reviews/5/1'],
  ['POST', '/api/maintenance-requests'],
  ['PATCH', '/api/maintenance-requests/1'],
  ['PATCH', '/api/maintenance-requests/1/schedule'],
  ['PATCH', '/api/maintenance-requests/1/resolve'],
  ['DELETE', '/api/maintenance-requests/1'],
  ['PATCH', '/api/users/5'],
  ['DELETE', '/api/users/5'],
  ['POST', '/api/auth/logout']
];

for (const [method, endpoint] of protectedWrites) {
  test(`HTTP: unauthenticated ${method} ${endpoint} returns 401`,
    async (t) => {
      const base = await startTestServer(t);
      const response = await fetch(`${base}${endpoint}`, {
        method
      });

      assert.equal(response.status, 401);
      await response.json();
    }
  );
}

test('HTTP: unauthorized request origin returns 403',
  async (t) => {
    const base = await startTestServer(t);

    const response = await fetch(`${base}/api/reviews`, {
      method: 'POST',
      headers: {
        Origin: 'https://unauthorized.example',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ rating: 5 })
    });

    assert.equal(response.status, 403);
    await response.json();
  }
);

test('HTTP: malformed JSON returns 400', async (t) => {
  const base = await startTestServer(t);

  const response = await fetch(`${base}/api/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: '{"rating":'
  });

  assert.equal(response.status, 400);
  await response.json();
});

test('HTTP: unsupported content type returns 415',
  async (t) => {
    const base = await startTestServer(t);

    const response = await fetch(`${base}/api/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain'
      },
      body: 'invalid request'
    });

    assert.equal(response.status, 415);
    await response.json();
  }
);

test('HTTP: oversized request returns 413', async (t) => {
  const base = await startTestServer(t);

  const response = await fetch(`${base}/api/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      comment: 'a'.repeat(110 * 1024)
    })
  });

  assert.equal(response.status, 413);
  await response.json();
});


const TEST_PASSWORD = 'FitMap-Test-Password-2026';
const TEST_HASH = bcrypt.hashSync(TEST_PASSWORD, 4);

function mockTestUser(role = 'visitor', municipalId = null) {
  const user = {
    user_id: 5,
    username: 'integration_test_user',
    email: 'integration@example.com',
    role,
    municipal_id: municipalId
  };

  pool.query.mock.mockImplementation(async (sql, params) => {
    if (/SELECT/i.test(sql) && /FROM users/i.test(sql)) {
      if (/LOWER\(email\)/i.test(sql)) {
        const rows = params[0] === user.email
          ? [{ ...user, password_hash: TEST_HASH }]
          : [];

        return { rows, rowCount: rows.length };
      }

      if (String(params?.[0]) === String(user.user_id)) {
        return { rows: [{ ...user }], rowCount: 1 };
      }
    }

    throw new Error('Unexpected database query');
  });

  return user;
}

async function apiCall(base, path, {
  method = 'GET',
  cookie,
  body
} = {}) {
  const headers = {};

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  return fetch(`${base}${path}`, {
    method,
    headers,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {})
  });
}

async function loginTestUser(base, user) {
  const response = await apiCall(base, '/api/auth/login', {
    method: 'POST',
    body: {
      email: user.email,
      password: TEST_PASSWORD
    }
  });

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.equal(data.user.user_id, user.user_id);
  assert.equal(data.user.role, user.role);
  assert.equal(
    Object.hasOwn(data.user, 'password_hash'),
    false
  );

  const setCookie = response.headers.get('set-cookie');

  assert.ok(setCookie);
  assert.match(setCookie, /fitmap\.sid=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);

  return setCookie.split(';')[0];
}

test('HTTP: login creates an authenticated session',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();

    const cookie = await loginTestUser(base, user);

    const response = await apiCall(base, '/api/auth/me', {
      cookie
    });

    assert.equal(response.status, 200);

    const data = await response.json();

    assert.equal(data.user.user_id, user.user_id);
    assert.equal(data.user.role, 'visitor');
    assert.equal(
      Object.hasOwn(data.user, 'password_hash'),
      false
    );
  }
);

test('HTTP: incorrect password does not create a session',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();

    const response = await apiCall(base, '/api/auth/login', {
      method: 'POST',
      body: {
        email: user.email,
        password: 'incorrect-password'
      }
    });

    assert.equal(response.status, 401);
    assert.equal(response.headers.get('set-cookie'), null);
    await response.json();
  }
);

test('HTTP: tampered session cookie is rejected',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();
    const cookie = await loginTestUser(base, user);

    const response = await apiCall(base, '/api/auth/me', {
      cookie: `${cookie}tampered`
    });

    assert.equal(response.status, 401);
    await response.json();
  }
);

test('HTTP: logout invalidates the existing session',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();
    const cookie = await loginTestUser(base, user);

    const logoutResponse = await apiCall(
      base,
      '/api/auth/logout',
      {
        method: 'POST',
        cookie
      }
    );

    assert.equal(logoutResponse.status, 204);
    assert.match(
      logoutResponse.headers.get('set-cookie') || '',
      /fitmap\.sid=/
    );

    const response = await apiCall(base, '/api/auth/me', {
      cookie
    });

    assert.equal(response.status, 401);
    await response.json();
  }
);

test('HTTP: visitor cannot access privileged endpoints',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();
    const cookie = await loginTestUser(base, user);

    const endpoints = [
      '/api/users',
      '/api/reports/commissions',
      '/api/reports/promotions',
      '/api/reports/plan-tiers',
      '/api/reports/equipment-demand',
      '/api/reports/gyms-export'
    ];

    for (const endpoint of endpoints) {
      const response = await apiCall(base, endpoint, {
        cookie
      });

      assert.equal(response.status, 403, endpoint);
      await response.json();
    }

    const response = await apiCall(
      base,
      '/api/maintenance-requests/1/resolve',
      {
        method: 'PATCH',
        cookie
      }
    );

    assert.equal(response.status, 403);
    await response.json();
  }
);

test('HTTP: visitor cannot modify another user records',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();
    const cookie = await loginTestUser(base, user);

    const requests = [
      {
        path: '/api/users/6',
        method: 'GET'
      },
      {
        path: '/api/users/6',
        method: 'PATCH',
        body: { username: 'unauthorized_change' }
      },
      {
        path: '/api/users/6',
        method: 'DELETE'
      },
      {
        path: '/api/reviews/6/1',
        method: 'PATCH',
        body: { rating: 1 }
      },
      {
        path: '/api/reviews/6/1',
        method: 'DELETE'
      }
    ];

    for (const { path, ...options } of requests) {
      const response = await apiCall(base, path, {
        ...options,
        cookie
      });

      assert.equal(response.status, 403, path);
      await response.json();
    }
  }
);

test('HTTP: visitor cannot escalate account privileges',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser();
    const cookie = await loginTestUser(base, user);

    const response = await apiCall(base, '/api/users/5', {
      method: 'PATCH',
      cookie,
      body: {
        role: 'developer',
        municipal_id: 1
      }
    });

    assert.equal(response.status, 403);
    await response.json();

    const meResponse = await apiCall(base, '/api/auth/me', {
      cookie
    });

    assert.equal(meResponse.status, 200);

    const data = await meResponse.json();
    assert.equal(data.user.role, 'visitor');
    assert.equal(data.user.municipal_id, null);
  }
);

test('HTTP: municipal admin cannot access another municipality',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser('municipal_admin', 1);
    const cookie = await loginTestUser(base, user);

    const response = await apiCall(
      base,
      '/api/municipal-entities/2/repair-queue',
      { cookie }
    );

    assert.equal(response.status, 403);
    await response.json();

    const financialResponse = await apiCall(
      base,
      '/api/reports/commissions',
      { cookie }
    );

    assert.equal(financialResponse.status, 403);
    await financialResponse.json();
  }
);

test('HTTP: developer can access the user directory',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser('developer');
    const cookie = await loginTestUser(base, user);

    const originalQuery = pool.query.mock.calls.length;

    pool.query.mock.mockImplementation(async (sql) => {
      assert.match(sql, /SELECT/i);
      assert.match(sql, /FROM users/i);
      assert.doesNotMatch(sql, /password_hash/i);

      return { rows: [{ ...user }], rowCount: 1 };
    });

    const response = await apiCall(base, '/api/users', {
      cookie
    });

    assert.equal(response.status, 200);
    await response.json();

    assert.ok(pool.query.mock.calls.length > originalQuery);
  }
);

test('HTTP: session permissions reflect current database role',
  async (t) => {
    const base = await startTestServer(t);
    const user = mockTestUser('developer');
    const cookie = await loginTestUser(base, user);

    // Simulate a role change in the database.
    user.role = 'visitor';

    const response = await apiCall(base, '/api/users', {
      cookie
    });

    assert.equal(response.status, 403);
    await response.json();

    const meResponse = await apiCall(base, '/api/auth/me', {
      cookie
    });

    assert.equal(meResponse.status, 200);

    const data = await meResponse.json();
    assert.equal(data.user.role, 'visitor');
  }
);
