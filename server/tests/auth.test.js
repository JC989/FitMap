import test from 'node:test';
import assert from 'node:assert/strict';
import { requireRole } from '../middleware/auth.js';
import { pool } from '../config/database.js';
import { createGym, updateGym, deleteGym } from '../controllers/gyms.js';

function mockResponse() {
  return {
    statusCode: 200,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.body = data;
      return this;
    },

    end() {
      return this;
    }
  };
}

test('Municipal admin is granted access', () => {
  const req = {
    user: { role: 'municipal_admin' }
  };

  const res = mockResponse();
  let accessGranted = false;

  requireRole('municipal_admin')(req, res, () => {
    accessGranted = true;
  });

  assert.equal(accessGranted, true);
});

test('Visitor is denied admin access', () => {
  const req = {
    user: { role: 'visitor' }
  };

  const res = mockResponse();

  requireRole('municipal_admin')(req, res, () => {
    assert.fail('Visitor should not have admin access');
  });

  assert.equal(res.statusCode, 403);
});

test('Unauthenticated user is denied access', () => {
  const req = {};
  const res = mockResponse();

  requireRole('municipal_admin')(req, res, () => {
    assert.fail('Unauthenticated user should not have access');
  });

  assert.equal(res.statusCode, 401);
});

test('Admin cannot create gym in another municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    body: { municipal_id: 2, name: 'Test Gym' }
  };

  const res = mockResponse();

  await createGym(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Admin cannot change gym municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { id: 1 },
    body: { municipal_id: 2 }
  };

  const res = mockResponse();

  await updateGym(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Gym update is restricted to admin municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { id: 7 },
    body: { name: 'Test Gym' }
  };

  const res = mockResponse();

  await updateGym(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /AND municipal_id = \$3/);
  assert.deepEqual(params, ['Test Gym', 7, 1]);
});

test('Gym deletion is restricted to admin municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rowCount: 0
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { id: 7 }
  };

  const res = mockResponse();

  await deleteGym(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /AND municipal_id = \$2/);
  assert.deepEqual(params, [7, 1]);
});