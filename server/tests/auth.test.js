import test from 'node:test';
import assert from 'node:assert/strict';
import { requireRole } from '../middleware/auth.js';
import { pool } from '../config/database.js';

import {
  createGym,
  updateGym,
  deleteGym
} from '../controllers/gyms.js';

import {
  createMaintenanceRequest,
  getMaintenanceRequests,
  getMaintenanceRequestById,
  updateMaintenanceRequest,
  resolveMaintenanceRequest,
  deleteMaintenanceRequest,
  getRepairQueue,
  scheduleMaintenanceRequest
} from '../controllers/maintenanceRequests.js';

import {
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem
} from '../controllers/equipmentInventory.js';

import {
  getMunicipalEntities,
  getMunicipalEntityById,
  createMunicipalEntity,
  updateMunicipalEntity,
  deleteMunicipalEntity
} from '../controllers/municipalEntities.js';

import {
  getPromotions,
  getPromotionById,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getPromotionsByGym
} from '../controllers/promotions.js';




import {
    getReviews,
    getReviewsByGym,
    getReview,
    createReview,
    updateReview,
    deleteReview
  } from '../controllers/reviews.js';

  import {
    getTrainerBookings,
    getTrainerBookingById,
    createTrainerBooking,
    updateTrainerBooking,
    deleteTrainerBooking
  } from '../controllers/trainerBookings.js';

  import {
    getCommissionReport,
    getPromotionRevenueReport,
    getPlanTierReport,
    getEquipmentDemandReport,
    exportGymsCsv
  } from '../controllers/reports.js';

  import {
    createChatHandler
  } from '../controllers/chat.js';

  import {
    getUsers,
    getUserById,
    updateUser,
    deleteUser
  } from '../controllers/users.js';

  import {
    register,
    login
  } from '../controllers/auth.js';

  import {
    requireAuth,
    requireSelf
  } from '../middleware/auth.js';

  import {
    securityHeaders,
    protectOrigin,
    handleApiError
  } from '../middleware/security.js';

  import {
    getEquipmentTypes,
    getEquipmentTypeById,
    createEquipmentType,
    updateEquipmentType,
    deleteEquipmentType
  } from '../controllers/equipmentTypes.js';

  import {
    getGyms,
    getGymById,
    getGymsNearby,
    filterEquipment
  } from '../controllers/gyms.js';

  import bcrypt from 'bcrypt';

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

test('Equipment update is restricted to admin municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { gymId: 7, equipmentTypeId: 1 },
    body: { quantity: 5 }
  };

  const res = mockResponse();

  await updateInventoryItem(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms\.gym_id = equipment_inventory\.gym_id/);
  assert.match(sql, /outdoor_gyms\.municipal_id = \$4/);
  assert.deepEqual(params, [5, 7, 1, 1]);
});

test('Equipment deletion is restricted to admin municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rowCount: 0
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { gymId: 7, equipmentTypeId: 1 }
  };

  const res = mockResponse();

  await deleteInventoryItem(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms\.gym_id = equipment_inventory\.gym_id/);
  assert.match(sql, /outdoor_gyms\.municipal_id = \$3/);
  assert.deepEqual(params, [7, 1, 1]);
});

test('Equipment creation is restricted to admin municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    body: {
      gym_id: 7,
      equipment_type_id: 1,
      quantity: 5
    }
  };

  const res = mockResponse();

  await createInventoryItem(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /WHERE EXISTS/);
  assert.match(sql, /WHERE gym_id = \$4/);
  assert.match(sql, /AND municipal_id = \$5/);
  assert.deepEqual(params, [7, 1, 5, 7, 1]);
});

test('Admin without municipality cannot manage equipment', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: [],
    rowCount: 0
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: null },
    params: { gymId: 1, equipmentTypeId: 1 },
    body: {
      gym_id: 1,
      equipment_type_id: 1,
      quantity: 5
    }
  };

  for (const controller of [
    createInventoryItem,
    updateInventoryItem,
    deleteInventoryItem
  ]) {
    const res = mockResponse();

    await controller(req, res);

    assert.equal(res.statusCode, 403);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Admin can create equipment in their municipality', async (t) => {
  const item = {
    gym_id: 1,
    equipment_type_id: 1,
    quantity: 5
  };

  const query = t.mock.method(pool, 'query', async () => ({
    rows: [item]
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    body: item
  };

  const res = mockResponse();

  await createInventoryItem(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(query.mock.callCount(), 1);
});

test('Admin can update equipment in their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: [{ gym_id: 1, equipment_type_id: 1, quantity: 10 }]
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { gymId: 1, equipmentTypeId: 1 },
    body: { quantity: 10 }
  };

  const res = mockResponse();

  await updateInventoryItem(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);
});

test('Admin can delete equipment in their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rowCount: 1
  }));

  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 },
    params: { gymId: 1, equipmentTypeId: 1 }
  };

  const res = mockResponse();

  await deleteInventoryItem(req, res);

  assert.equal(res.statusCode, 204);
  assert.equal(query.mock.callCount(), 1);
});

test('Developer is granted equipment type management access', () => {
  const req = {
    user: { role: 'developer' }
  };

  const res = mockResponse();
  let nextCalled = false;

  requireRole('developer')(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test('Municipal admin is denied equipment type management access', () => {
  const req = {
    user: { role: 'municipal_admin', municipal_id: 1 }
  };

  const res = mockResponse();
  let nextCalled = false;

  requireRole('developer')(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});

test('Maintenance request creation prevents identity spoofing and protected field manipulation', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: [{
      request_id: 1,
      reported_by: 5,
      status: 'open'
    }]
  }));

  const req = {
    user: {
      user_id: 5,
      role: 'visitor'
    },
    body: {
      gym_id: 1,
      equipment_type_id: 2,
      description: 'Broken equipment',
      reported_by: 99,
      handled_by: 10,
      status: 'resolved',
      scheduled_for: '2026-12-20',
      resolved_at: '2026-12-21'
    }
  };

  const res = mockResponse();

  await createMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /reported_by/);
  assert.doesNotMatch(sql, /handled_by|status|scheduled_for|resolved_at/);

  assert.deepEqual(params, [
    1,
    2,
    'Broken equipment',
    5
  ]);
});

test('Visitor can only list their own maintenance requests', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 5,
      role: 'visitor'
    }
  };

  const res = mockResponse();

  await getMaintenanceRequests(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /WHERE reported_by = \$1/);
  assert.match(sql, /ORDER BY created_at DESC/);
  assert.deepEqual(params, [5]);
});

test('Municipal admin can only list maintenance requests in their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    }
  };

  const res = mockResponse();

  await getMaintenanceRequests(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /WHERE EXISTS/);
  assert.match(sql, /outdoor_gyms.gym_id = maintenance_requests.gym_id/);
  assert.match(sql, /outdoor_gyms.municipal_id = \$1/);
  assert.match(sql, /ORDER BY created_at DESC/);
  assert.deepEqual(params, [1]);
});

test('Developer can list all maintenance requests', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: [
      { request_id: 1, gym_id: 1, reported_by: 5 },
      { request_id: 2, gym_id: 7, reported_by: 8 }
    ]
  }));

  const req = {
    user: {
      user_id: 20,
      role: 'developer'
    }
  };

  const res = mockResponse();

  await getMaintenanceRequests(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.equal(
    sql,
    'SELECT * FROM maintenance_requests ORDER BY created_at DESC'
  );

  assert.deepEqual(params, []);
});

test('Municipal admin without municipality cannot list maintenance requests', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: null
    }
  };

  const res = mockResponse();

  await getMaintenanceRequests(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Visitor cannot retrieve another users maintenance request', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 5,
      role: 'visitor'
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await getMaintenanceRequestById(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /WHERE request_id = \$1/);
  assert.match(sql, /AND reported_by = \$2/);
  assert.deepEqual(params, [12, 5]);
});

test('Municipal admin cannot retrieve maintenance requests outside their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await getMaintenanceRequestById(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /WHERE request_id = \$1/);
  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms.gym_id = maintenance_requests.gym_id/);
  assert.match(sql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(params, [12, 1]);
});

test('Developer can retrieve any maintenance request', async (t) => {
  const item = {
    request_id: 12,
    gym_id: 7,
    reported_by: 8
  };

  const query = t.mock.method(pool, 'query', async () => ({
    rows: [item]
  }));

  const req = {
    user: {
      user_id: 20,
      role: 'developer'
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await getMaintenanceRequestById(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.equal(
    sql,
    'SELECT * FROM maintenance_requests WHERE request_id = $1'
  );

  assert.deepEqual(params, [12]);
});

test('Municipal admin cannot update maintenance requests outside their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      description: 'Equipment needs repair'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /UPDATE maintenance_requests/);
  assert.match(sql, /SET description = \$1/);
  assert.match(sql, /WHERE request_id = \$2/);
  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms.gym_id = maintenance_requests.gym_id/);
  assert.match(sql, /outdoor_gyms.municipal_id = \$3/);

  assert.deepEqual(params, [
    'Equipment needs repair',
    12,
    1
  ]);
});

test('Municipal admin can update maintenance requests in their municipality', async (t) => {
  const updatedRequest = {
    request_id: 12,
    gym_id: 1,
    description: 'Repair scheduled',
    scheduled_for: null
  };

  const query = t.mock.method(pool, 'query', async () => ({
    rows: [updatedRequest]
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      description: 'Repair scheduled',
      scheduled_for: '2026-12-20T10:00:00Z'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /SET description = \$1/);
  assert.doesNotMatch(sql, /scheduled_for/);
  assert.match(sql, /WHERE request_id = \$2/);
  assert.match(sql, /outdoor_gyms\.municipal_id = \$3/);

  assert.deepEqual(params, [
   'Repair scheduled',
   12,
   1
 ]);
 });

test('Maintenance request update ignores protected fields', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: [
      {
        request_id: 12,
        description: 'Updated description'
      }
    ]
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      description: 'Updated description',
      gym_id: 99,
      equipment_type_id: 99,
      reported_by: 99,
      handled_by: 99,
      status: 'resolved',
      resolved_at: '2026-12-20T10:00:00Z'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /SET description = \$1\s+WHERE/);

  assert.deepEqual(params, [
    'Updated description',
    12,
    1
  ]);
});

test('Municipal admin without municipality cannot update maintenance requests', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: null
    },
    params: {
      id: 12
    },
    body: {
      description: 'Updated description'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance request update rejects requests with no valid fields', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      gym_id: 99,
      equipment_type_id: 99,
      reported_by: 99,
      handled_by: 99,
      status: 'resolved',
      resolved_at: '2026-12-20T10:00:00Z'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});

test('Municipal admin without municipality cannot resolve maintenance requests', async (t) => {
  const connect = t.mock.method(pool, 'connect', async () => {
    throw new Error('Database connection should not be opened');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: null
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(connect.mock.callCount(), 0);
});

test('Municipal admin cannot resolve maintenance requests outside their municipality', async (t) => {
  const client = {
    query: t.mock.fn(async () => ({ rows: [] })),
    release: t.mock.fn()
  };

  const connect = t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(connect.mock.callCount(), 1);
  assert.equal(client.query.mock.callCount(), 4);

  const calls = client.query.mock.calls;

  assert.equal(calls[0].arguments[0], 'BEGIN');

  const [updateSql, updateParams] = calls[1].arguments;

  assert.match(updateSql, /UPDATE maintenance_requests/);
  assert.match(updateSql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(updateParams, [12, 1, 10]);

  assert.equal(calls[2].arguments[0], 'ROLLBACK');

  const [selectSql, selectParams] = calls[3].arguments;

  assert.match(selectSql, /SELECT 1 FROM maintenance_requests/);
  assert.match(selectSql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(selectParams, [12, 1]);

  assert.equal(client.release.mock.callCount(), 1);
});

test('Municipal admin cannot resolve an already resolved maintenance request', async (t) => {
  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql.includes('SELECT 1 FROM maintenance_requests')) {
        return { rows: [{ '?column?': 1 }] };
      }

      return { rows: [] };
    }),
    release: t.mock.fn()
  };

  const connect = t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 409);
  assert.equal(connect.mock.callCount(), 1);
  assert.equal(client.query.mock.callCount(), 4);

  const calls = client.query.mock.calls;

  assert.equal(calls[0].arguments[0], 'BEGIN');

  const [updateSql, updateParams] = calls[1].arguments;

  assert.match(updateSql, /status <> 'resolved'/);
  assert.deepEqual(updateParams, [12, 1, 10]);

  assert.equal(calls[2].arguments[0], 'ROLLBACK');

  const [selectSql, selectParams] = calls[3].arguments;

  assert.match(selectSql, /status = 'resolved'/);
  assert.match(selectSql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(selectParams, [12, 1]);

  assert.equal(client.release.mock.callCount(), 1);
});

test('Municipal admin can resolve maintenance requests in their municipality', async (t) => {
  const resolvedRequest = {
    request_id: 12,
    gym_id: 1,
    equipment_type_id: 2,
    status: 'resolved',
    handled_by: 10
  };

  const updatedEquipment = {
    gym_id: 1,
    equipment_type_id: 2,
    condition: 'good'
  };

  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql.includes('UPDATE maintenance_requests')) {
        return { rows: [resolvedRequest] };
      }

      if (sql.includes('UPDATE equipment_inventory')) {
        return { rows: [updatedEquipment] };
      }

      return { rows: [] };
    }),
    release: t.mock.fn()
  };

  const connect = t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(connect.mock.callCount(), 1);
  assert.equal(client.query.mock.callCount(), 4);

  const calls = client.query.mock.calls;

  assert.equal(calls[0].arguments[0], 'BEGIN');

  const [requestSql, requestParams] = calls[1].arguments;

  assert.match(requestSql, /UPDATE maintenance_requests/);
  assert.match(requestSql, /status = 'resolved'/);
  assert.match(requestSql, /resolved_at = now\(\)/);
  assert.match(requestSql, /handled_by = \$3/);
  assert.match(requestSql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(requestParams, [12, 1, 10]);

  const [inventorySql, inventoryParams] = calls[2].arguments;

  assert.match(inventorySql, /UPDATE equipment_inventory/);
  assert.match(inventorySql, /condition = 'good'/);
  assert.match(inventorySql, /outdoor_gyms.municipal_id = \$3/);
  assert.deepEqual(inventoryParams, [1, 2, 1]);

  assert.equal(calls[3].arguments[0], 'COMMIT');
  assert.equal(client.release.mock.callCount(), 1);
});

test('Maintenance resolution uses authenticated handler and ignores spoofed fields', async (t) => {
  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql.includes('UPDATE maintenance_requests')) {
        return {
          rows: [{
            request_id: 12,
            gym_id: 1,
            equipment_type_id: 2,
            handled_by: 10,
            status: 'resolved'
          }]
        };
      }

      if (sql.includes('UPDATE equipment_inventory')) {
        return {
          rows: [{
            gym_id: 1,
            equipment_type_id: 2,
            condition: 'good'
          }]
        };
      }

      return { rows: [] };
    }),
    release: t.mock.fn()
  };

  t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      handled_by: 99,
      municipal_id: 99,
      status: 'open',
      resolved_at: '2020-01-01T00:00:00Z',
      gym_id: 99,
      equipment_type_id: 99
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(client.query.mock.callCount(), 4);

  const calls = client.query.mock.calls;

  const [requestSql, requestParams] = calls[1].arguments;

  assert.match(requestSql, /handled_by = \$3/);
  assert.match(requestSql, /status = 'resolved'/);
  assert.match(requestSql, /resolved_at = now\(\)/);
  assert.deepEqual(requestParams, [12, 1, 10]);

  const [inventorySql, inventoryParams] = calls[2].arguments;

  assert.match(inventorySql, /UPDATE equipment_inventory/);
  assert.deepEqual(inventoryParams, [1, 2, 1]);

  assert.equal(calls[3].arguments[0], 'COMMIT');
  assert.equal(client.release.mock.callCount(), 1);
});

test('Maintenance resolution rolls back when equipment inventory is not found', async (t) => {
  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql.includes('UPDATE maintenance_requests')) {
        return {
          rows: [{
            request_id: 12,
            gym_id: 1,
            equipment_type_id: 2,
            status: 'resolved',
            handled_by: 10
          }]
        };
      }

      return { rows: [] };
    }),
    release: t.mock.fn()
  };

  const connect = t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(connect.mock.callCount(), 1);
  assert.equal(client.query.mock.callCount(), 4);

  const calls = client.query.mock.calls;

  assert.equal(calls[0].arguments[0], 'BEGIN');

  assert.match(
    calls[1].arguments[0],
    /UPDATE maintenance_requests/
  );

  const [inventorySql, inventoryParams] = calls[2].arguments;

  assert.match(inventorySql, /UPDATE equipment_inventory/);
  assert.match(inventorySql, /outdoor_gyms.municipal_id = \$3/);
  assert.deepEqual(inventoryParams, [1, 2, 1]);

  assert.equal(calls[3].arguments[0], 'ROLLBACK');

  assert.equal(
    calls.some(call => call.arguments[0] === 'COMMIT'),
    false
  );

  assert.equal(client.release.mock.callCount(), 1);
});

test('Maintenance resolution rolls back when a database error occurs', async (t) => {
  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql.includes('UPDATE maintenance_requests')) {
        return {
          rows: [{
            request_id: 12,
            gym_id: 1,
            equipment_type_id: 2,
            status: 'resolved',
            handled_by: 10
          }]
        };
      }

      if (sql.includes('UPDATE equipment_inventory')) {
        throw new Error('Simulated database error');
      }

      return { rows: [] };
    }),
    release: t.mock.fn()
  };

  const connect = t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 500);
  assert.equal(connect.mock.callCount(), 1);
  assert.equal(client.query.mock.callCount(), 4);

  const calls = client.query.mock.calls;

  assert.equal(calls[0].arguments[0], 'BEGIN');

  assert.match(
    calls[1].arguments[0],
    /UPDATE maintenance_requests/
  );

  assert.match(
    calls[2].arguments[0],
    /UPDATE equipment_inventory/
  );

  assert.equal(calls[3].arguments[0], 'ROLLBACK');

  assert.equal(
    calls.some(call => call.arguments[0] === 'COMMIT'),
    false
  );

  assert.equal(client.release.mock.callCount(), 1);
});

test('Maintenance resolution handles database connection failure', async (t) => {
  const connect = t.mock.method(pool, 'connect', async () => {
    throw new Error('Simulated connection failure');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 500);
  assert.equal(connect.mock.callCount(), 1);
});

test('Municipal admin without a municipality cannot delete maintenance requests', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: null
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await deleteMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Municipal admin cannot delete maintenance requests outside their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    return { rowCount: 0 };
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await deleteMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /DELETE FROM maintenance_requests/);
  assert.match(sql, /WHERE request_id = \$1/);
  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms.gym_id = maintenance_requests.gym_id/);
  assert.match(sql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(params, [12, 1]);
});

test('Municipal admin can delete maintenance requests in their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    return { rowCount: 1 };
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();
  res.end = t.mock.fn(() => res);

  await deleteMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 204);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /DELETE FROM maintenance_requests/);
  assert.match(sql, /WHERE request_id = \$1/);
  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms.gym_id = maintenance_requests.gym_id/);
  assert.match(sql, /outdoor_gyms.municipal_id = \$2/);
  assert.deepEqual(params, [12, 1]);

  assert.equal(res.end.mock.callCount(), 1);
});

test('Municipal admin without a municipality cannot access the repair queue', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: null
    },
    params: {
      id: '1'
    }
  };

  const res = mockResponse();

  await getRepairQueue(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Municipal admin cannot access another municipality repair queue', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: '2'
    }
  };

  const res = mockResponse();

  await getRepairQueue(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Municipal admin can access their own municipality repair queue', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    return {
      rows: [{
        request_id: 12,
        gym: 'Central Park Outdoor Gym',
        equipment: 'Pull-up Bar',
        condition: 'poor',
        status: 'open',
        description: 'Broken equipment',
        reported_by: 'visitor1',
        days_open: 3
      }]
    };
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: '1'
    }
  };

  const res = mockResponse();

  await getRepairQueue(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /FROM maintenance_requests mr/);
  assert.match(sql, /g.municipal_id = \$1/);
  assert.match(sql, /mr.status <> 'resolved'/);
  assert.match(sql, /ORDER BY mr.created_at/);
  assert.deepEqual(params, ['1']);
});

test('Developer can access any municipality repair queue', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    return {
      rows: [{
        request_id: 15,
        gym: 'Outdoor Fitness Park',
        equipment: 'Pull-up Bar',
        condition: 'poor',
        status: 'open',
        description: 'Equipment needs repair',
        reported_by: 'visitor2',
        days_open: 5
      }]
    };
  });

  const req = {
    user: {
      user_id: 20,
      role: 'developer',
      municipal_id: null
    },
    params: {
      id: '2'
    }
  };

  const res = mockResponse();

  await getRepairQueue(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /FROM maintenance_requests mr/);
  assert.match(sql, /g.municipal_id = \$1/);
  assert.match(sql, /mr.status <> 'resolved'/);
  assert.match(sql, /ORDER BY mr.created_at/);
  assert.deepEqual(params, ['2']);
});

test('Municipal admin without municipality cannot schedule maintenance requests', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: null
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: new Date(Date.now() + 86400000).toISOString()
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance scheduling rejects a missing request body', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance scheduling rejects a missing scheduled date', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {}
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance scheduling rejects an invalid scheduled date', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: 'not-a-valid-date'
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance scheduling rejects dates without timezone information', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const futureDate = new Date(Date.now() + 86400000)
    .toISOString()
    .slice(0, 19);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: futureDate
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});
test('Maintenance scheduling rejects impossible calendar dates', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const futureYear = new Date().getUTCFullYear() + 1;

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: `${futureYear}-02-30T10:00:00Z`
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance scheduling rejects dates in the past', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const pastDate = new Date(Date.now() - 86400000)
    .toISOString();

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: pastDate
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 0);
});

test('Municipal admin cannot schedule maintenance requests outside their municipality', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const futureDate = new Date(Date.now() + 86400000)
    .toISOString();

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: futureDate
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /UPDATE maintenance_requests/);
  assert.match(sql, /WHERE request_id = \$2/);
  assert.match(sql, /AND EXISTS/);
  assert.match(sql, /outdoor_gyms\.gym_id = maintenance_requests\.gym_id/);
  assert.match(sql, /outdoor_gyms\.municipal_id = \$3/);

  assert.deepEqual(params, [
    futureDate,
    12,
    1
  ]);
});

test('Municipal admin cannot schedule an already resolved maintenance request', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const futureDate = new Date(Date.now() + 86400000)
    .toISOString();

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: futureDate
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /status IN \('open', 'scheduled'\)/);
  assert.match(sql, /outdoor_gyms\.municipal_id = \$3/);

  assert.deepEqual(params, [
    futureDate,
    12,
    1
  ]);
});

test('Municipal admin can schedule maintenance requests in their municipality', async (t) => {
  const futureDate = new Date(Date.now() + 86400000)
    .toISOString();

  const query = t.mock.method(pool, 'query', async () => ({
    rows: [{
      request_id: 12,
      gym_id: 5,
      equipment_type_id: 2,
      status: 'scheduled',
      scheduled_for: futureDate
    }]
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: futureDate
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /UPDATE maintenance_requests/);
  assert.match(sql, /SET status = 'scheduled', scheduled_for = \$1/);
  assert.match(sql, /WHERE request_id = \$2/);
  assert.match(sql, /status IN \('open', 'scheduled'\)/);
  assert.match(sql, /outdoor_gyms\.municipal_id = \$3/);
  assert.match(sql, /RETURNING \*/);

  assert.deepEqual(params, [
    futureDate,
    12,
    1
  ]);
});

test('Maintenance scheduling ignores spoofed protected fields', async (t) => {
  const futureDate = new Date(Date.now() + 86400000)
    .toISOString();

  const query = t.mock.method(pool, 'query', async () => ({
    rows: [{
      request_id: 12,
      status: 'scheduled',
      scheduled_for: futureDate
    }]
  }));

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: futureDate,
      status: 'resolved',
      handled_by: 999,
      reported_by: 999,
      municipal_id: 2,
      gym_id: 999,
      equipment_type_id: 999,
      resolved_at: futureDate,
      request_id: 999
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(query.mock.callCount(), 1);

  const [sql, params] = query.mock.calls[0].arguments;

  assert.match(sql, /SET status = 'scheduled', scheduled_for = \$1/);

  const setClause = sql.split('SET')[1].split('WHERE')[0];

  assert.doesNotMatch(setClause,
    /handled_by|reported_by|municipal_id|gym_id|equipment_type_id|resolved_at|request_id/
  );

  assert.deepEqual(params, [
    futureDate,
    12,
    1
  ]);
});

test('Maintenance scheduling handles database errors', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database connection failed');
  });

  const futureDate = new Date(Date.now() + 86400000)
    .toISOString();

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      scheduled_for: futureDate
    }
  };

  const res = mockResponse();

  await scheduleMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 500);
  assert.equal(query.mock.callCount(), 1);

  assert.deepEqual(res.body, {
    error: 'Unable to schedule maintenance request'
});
});

test('Maintenance scheduling rejects invalid clock times', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const futureYear = new Date().getUTCFullYear() + 1;

  const invalidTimes = [
    '24:00:00',
    '12:60:00',
    '12:30:60'
  ];

  for (const time of invalidTimes) {
    const req = {
      user: {
        user_id: 10,
        role: 'municipal_admin',
        municipal_id: 1
      },
      params: {
        id: 12
      },
      body: {
        scheduled_for: `${futureYear}-06-15T${time}Z`
      }
    };

    const res = mockResponse();

    await scheduleMaintenanceRequest(req, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance resolution discards database client when rollback fails', async (t) => {
  const rollbackError = new Error('Rollback failed');

  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql === 'BEGIN') {
        return {};
      }

      if (sql === 'ROLLBACK') {
        throw rollbackError;
      }

      throw new Error('Database update failed');
    }),

    release: t.mock.fn()
  };

  t.mock.method(pool, 'connect', async () => client);

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {}
  };

  const res = mockResponse();

  await resolveMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 500);

  assert.equal(client.query.mock.callCount(), 3);

  assert.equal(
    client.query.mock.calls[2].arguments[0],
    'ROLLBACK'
  );

  assert.equal(client.release.mock.callCount(), 1);

  assert.equal(
    client.release.mock.calls[0].arguments[0],
    rollbackError
  );
});

test('Maintenance retrieval does not expose internal database errors', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error(
      'relation maintenance_requests does not exist'
    );
  });

  const req = {
    user: {
      user_id: 10,
      role: 'developer',
      municipal_id: null
    }
  };

  const res = mockResponse();

  await getMaintenanceRequests(req, res);

  assert.equal(res.statusCode, 500);
  assert.equal(query.mock.callCount(), 1);

  assert.deepEqual(res.body, {
    error: 'Internal server error'
  });
});


test('Maintenance creation does not expose internal database errors', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error(
      'Database connection failed for maintenance_requests'
    );
  });

  const req = {
    user: {
      user_id: 10,
      role: 'visitor',
      municipal_id: null
    },
    body: {
      gym_id: 5,
      equipment_type_id: 2,
      description: 'Broken equipment'
    }
  };

  const res = mockResponse();

  await createMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 500);
  assert.equal(query.mock.callCount(), 1);

  assert.deepEqual(res.body, {
    error: 'Internal server error'
  });
});

test('Maintenance creation returns a safe response for invalid input', async (t) => {
  const databaseError = new Error(
    'null value in column gym_id violates not-null constraint'
  );

  databaseError.code = '23502';

  const query = t.mock.method(pool, 'query', async () => {
    throw databaseError;
  });

  const req = {
    user: {
      user_id: 10,
      role: 'visitor',
      municipal_id: null
    },
    body: {
        gym_id: 5,
        equipment_type_id: 2,
        description: 'Broken equipment'
        }
    };

  const res = mockResponse();

  await createMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 1);

  assert.deepEqual(res.body, {
    error: 'Invalid maintenance request data'
  });
});


test('Maintenance update does not expose internal database errors', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error(
      'Database update failed for maintenance_requests'
    );
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      description: 'Equipment requires replacement'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 500);
  assert.equal(query.mock.callCount(), 1);

  assert.deepEqual(res.body, {
    error: 'Internal server error'
  });
});


test('Maintenance update returns a safe response for invalid input', async (t) => {
  const databaseError = new Error(
    'invalid input syntax for type integer'
  );

  databaseError.code = '22P02';

  const query = t.mock.method(pool, 'query', async () => {
    throw databaseError;
  });

  const req = {
    user: {
      user_id: 10,
      role: 'municipal_admin',
      municipal_id: 1
    },
    params: {
      id: 12
    },
    body: {
      description: 'Equipment requires repair'
    }
  };

  const res = mockResponse();

  await updateMaintenanceRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(query.mock.callCount(), 1);

  assert.deepEqual(res.body, {
    error: 'Invalid maintenance update data'
  });
});

test('Maintenance creation rejects malformed request bodies', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be queried');
  });

  const invalidBodies = [
    undefined,
    null,
    'invalid body',
    123,
    true,
    []
  ];

  for (const body of invalidBodies) {
    const req = {
      user: {
        user_id: 10,
        role: 'visitor',
        municipal_id: null
      },
      body
    };

    const res = mockResponse();

    await createMaintenanceRequest(req, res);

    assert.equal(res.statusCode, 400);

    assert.deepEqual(res.body, {
      error: 'Invalid request body'
    });
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Maintenance update rejects malformed request bodies', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be queried');
    });

    for (const body of [undefined, null, 'invalid', 123, true, []]) {
      const req = {
        user: {
          user_id: 10,
          role: 'municipal_admin',
          municipal_id: 1
        },
        params: { id: 12 },
        body
      };

      const res = mockResponse();

      await updateMaintenanceRequest(req, res);

      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, {
        error: 'Invalid request body'
      });
    }

    assert.equal(query.mock.callCount(), 0);
  });


  test('Maintenance creation rejects invalid required IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be queried');
    });

    const invalidIds = [
      undefined,
      null,
      0,
      -1,
      1.5,
      'invalid',
      true,
      [],
      2147483648
    ];

    for (const id of invalidIds) {
      for (const body of [
        { gym_id: id, equipment_type_id: 2 },
        { gym_id: 5, equipment_type_id: id }
      ]) {
        const req = {
          user: {
            user_id: 10,
            role: 'visitor',
            municipal_id: null
          },
          body
        };

        const res = mockResponse();

        await createMaintenanceRequest(req, res);

        assert.equal(res.statusCode, 400);
        assert.deepEqual(res.body, {
          error: 'Valid gym_id and equipment_type_id are required'
        });
      }
    }

    assert.equal(query.mock.callCount(), 0);
  });


  test('Maintenance creation rejects invalid descriptions', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be queried');
    });

    for (const description of [123, true, [], {}]) {
      const req = {
        user: {
          user_id: 10,
          role: 'visitor',
          municipal_id: null
        },
        body: {
          gym_id: 5,
          equipment_type_id: 2,
          description
        }
      };

      const res = mockResponse();

      await createMaintenanceRequest(req, res);

      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, {
        error: 'Description must be a string or null'
      });
    }

    assert.equal(query.mock.callCount(), 0);
  });


  test('Maintenance update rejects invalid descriptions', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be queried');
    });

    for (const description of [123, true, [], {}]) {
      const req = {
        user: {
          user_id: 10,
          role: 'municipal_admin',
          municipal_id: 1
        },
        params: { id: 12 },
        body: { description }
      };

      const res = mockResponse();

      await updateMaintenanceRequest(req, res);

      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, {
        error: 'Description must be a string or null'
      });
    }

    assert.equal(query.mock.callCount(), 0);
  });


  test('Maintenance controllers reject invalid request IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be queried');
    });

    const connect = t.mock.method(pool, 'connect', async () => {
      throw new Error('Database should not be connected');
    });

    const controllers = [
      getMaintenanceRequestById,
      updateMaintenanceRequest,
      scheduleMaintenanceRequest,
      resolveMaintenanceRequest,
      deleteMaintenanceRequest
    ];

    const invalidIds = [
      undefined,
      null,
      'invalid',
      '0',
      '-1',
      '1.5',
      '2147483648'
    ];

    for (const controller of controllers) {
      for (const id of invalidIds) {
        const req = {
          user: {
            user_id: 10,
            role: 'municipal_admin',
            municipal_id: 1
          },
          params: { id },
          body: {
            description: 'Repair needed',
            scheduled_for: new Date(
              Date.now() + 86400000
            ).toISOString()
          }
        };

        const res = mockResponse();

        await controller(req, res);

        assert.equal(res.statusCode, 400);
        assert.deepEqual(res.body, {
          error: 'Invalid maintenance request ID'
        });
      }
    }

    assert.equal(query.mock.callCount(), 0);
    assert.equal(connect.mock.callCount(), 0);
  });


  test('Repair queue rejects invalid municipality IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be queried');
    });

    for (const id of ['invalid', '0', '-1', '1.5', '2147483648']) {
      const req = {
        user: {
          user_id: 10,
          role: 'developer',
          municipal_id: null
        },
        params: { id }
      };

      const res = mockResponse();

      await getRepairQueue(req, res);

      assert.equal(res.statusCode, 400);
      assert.deepEqual(res.body, {
        error: 'Invalid municipality ID'
      });
    }

    assert.equal(query.mock.callCount(), 0);
  });


  // ======================================================
  // BATCH 4: MUNICIPAL ENTITY AND PROMOTION SECURITY TESTS
  // ======================================================

  test('Developer can manage municipal entities', () => {
    const req = { user: { role: 'developer' } }
    const res = mockResponse()
    let called = false

    requireRole('developer')(req, res, () => {
      called = true
    })

    assert.equal(called, true)
  })

  test('Non-developers cannot manage municipal entities', () => {
    for (const role of [
      'visitor', 'municipal_admin', 'trainer', 'business'
    ]) {
      const req = { user: { role } }
      const res = mockResponse()

      requireRole('developer')(req, res, () => {
        assert.fail('Unauthorized role granted access')
      })

      assert.equal(res.statusCode, 403)
    }
  })

  test('Business users can manage promotions', () => {
    const req = { user: { role: 'business' } }
    const res = mockResponse()
    let called = false

    requireRole('business')(req, res, () => {
      called = true
    })

    assert.equal(called, true)
  })

  test('Non-business users cannot manage promotions', () => {
    for (const role of [
      'visitor', 'municipal_admin', 'developer', 'trainer'
    ]) {
      const req = { user: { role } }
      const res = mockResponse()

      requireRole('business')(req, res, () => {
        assert.fail('Unauthorized role granted access')
      })

      assert.equal(res.statusCode, 403)
    }
  })

  test('Municipal creation ignores protected ID fields', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.ok(!sql.includes('municipal_id'))
      assert.deepEqual(params, ['Test City', 'city'])

      return {
        rows: [{ municipal_id: 1, name: 'Test City' }]
      }
    })

    const req = {
      body: {
        municipal_id: 999,
        name: 'Test City',
        entity_type: 'city'
      }
    }

    const res = mockResponse()

    await createMunicipalEntity(req, res)

    assert.equal(res.statusCode, 201)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Municipal creation rejects invalid required fields', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid input reached database')
    })

    const bodies = [
      null,
      [],
      {},
      { name: '', entity_type: 'city' },
      { name: 'City' },
      { name: 'City', entity_type: 'x'.repeat(51) }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await createMunicipalEntity({ body }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Municipal updates reject invalid contact fields and plan tiers', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid input reached database')
    })

    const bodies = [
      { plan_tier: 'invalid' },
      { contact_email: 'not-an-email' },
      { phone: '1'.repeat(21) },
      { name: null },
      { municipal_id: 999 }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await updateMunicipalEntity({
        params: { id: '1' },
        body
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Municipal controllers reject invalid IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid ID reached database')
    })

    const controllers = [
      getMunicipalEntityById,
      updateMunicipalEntity,
      deleteMunicipalEntity
    ]

    for (const controller of controllers) {
      for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
        const res = mockResponse()

        await controller({
          params: { id },
          body: { name: 'Updated City' }
        }, res)

        assert.equal(res.statusCode, 400)
      }
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Municipal deletion safely handles foreign key conflicts', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw Object.assign(new Error('Internal constraint details'), {
        code: '23503'
      })
    })

    const res = mockResponse()

    await deleteMunicipalEntity({
      params: { id: '1' }
    }, res)

    assert.equal(res.statusCode, 409)
    assert.ok(!JSON.stringify(res.body).includes('Internal constraint'))
  })

  test('Municipal retrieval hides internal database errors', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw new Error('Sensitive database details')
    })

    const res = mockResponse()

    await getMunicipalEntities({}, res)

    assert.equal(res.statusCode, 500)
    assert.deepEqual(res.body, {
      error: 'Internal server error'
    })
  })

  const validPromotionBody = () => ({
    gym_id: 5,
    promo_type: 'offer',
    title: 'Test promotion',
    details: 'Test details',
    start_date: '2027-01-01',
    end_date: '2027-02-01',
    fee: 25
  })

  test('Promotion creation prevents business identity spoofing', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.ok(sql.includes('business_id'))
      assert.ok(!sql.includes('promotion_id'))
      assert.equal(params[params.length - 1], 7)
      assert.ok(!params.includes(999))

      return {
        rows: [{ promotion_id: 1, business_id: 7 }]
      }
    })

    const req = {
      user: { user_id: 7, role: 'business' },
      body: {
        ...validPromotionBody(),
        business_id: 999,
        promotion_id: 999
      }
    }

    const res = mockResponse()

    await createPromotion(req, res)

    assert.equal(res.statusCode, 201)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Promotion creation supports a null gym ID', async (t) => {
    t.mock.method(pool, 'query', async (sql, params) => {
      assert.ok(params.includes(null))

      return {
        rows: [{ promotion_id: 1, gym_id: null }]
      }
    })

    const res = mockResponse()

    await createPromotion({
      user: { user_id: 7, role: 'business' },
      body: {
        ...validPromotionBody(),
        gym_id: null
      }
    }, res)

    assert.equal(res.statusCode, 201)
  })

  test('Promotion creation rejects invalid input', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid promotion reached database')
    })

    const bodies = [
      null,
      [],
      {},
      { ...validPromotionBody(), gym_id: -1 },
      { ...validPromotionBody(), promo_type: 'invalid' },
      { ...validPromotionBody(), title: '' },
      { ...validPromotionBody(), details: 123 },
      { ...validPromotionBody(), fee: -1 },
      { ...validPromotionBody(), fee: 1.999 },
      { ...validPromotionBody(), fee: 100000000 },
      { ...validPromotionBody(), start_date: '2027-02-30' },
      { ...validPromotionBody(), end_date: '2026-12-01' }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await createPromotion({
        user: { user_id: 7, role: 'business' },
        body
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Business can update own promotion without changing ownership', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE promotion_id = \$2/)
      assert.match(sql, /AND business_id = \$3/)
      assert.ok(!/SET\s+business_id/.test(sql))
      assert.deepEqual(params, ['Updated title', '12', 7])

      return {
        rows: [{ promotion_id: 12, business_id: 7 }]
      }
    })

    const res = mockResponse()

    await updatePromotion({
      user: { user_id: 7, role: 'business' },
      params: { id: '12' },
      body: {
        title: 'Updated title',
        business_id: 999
      }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Business cannot update another business promotion', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND business_id = \$3/)
      assert.deepEqual(params, ['Updated title', '12', 7])

      return { rows: [] }
    })

    const res = mockResponse()

    await updatePromotion({
      user: { user_id: 7, role: 'business' },
      params: { id: '12' },
      body: { title: 'Updated title' }
    }, res)

    assert.equal(res.statusCode, 404)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Promotion update rejects ownership-only changes and invalid data', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid update reached database')
    })

    const bodies = [
      null,
      [],
      {},
      { business_id: 999 },
      { promotion_id: 999 },
      { fee: -10 },
      { promo_type: 'invalid' },
      { start_date: 'invalid' },
      {
        start_date: '2027-02-01',
        end_date: '2027-01-01'
      }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await updatePromotion({
        user: { user_id: 7, role: 'business' },
        params: { id: '12' },
        body
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Business cannot delete another business promotion', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND business_id = \$2/)
      assert.deepEqual(params, ['12', 7])

      return { rowCount: 0 }
    })

    const res = mockResponse()

    await deletePromotion({
      user: { user_id: 7, role: 'business' },
      params: { id: '12' }
    }, res)

    assert.equal(res.statusCode, 404)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Business can delete its own promotion', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND business_id = \$2/)
      assert.deepEqual(params, ['12', 7])

      return { rowCount: 1 }
    })

    const res = mockResponse()

    await deletePromotion({
      user: { user_id: 7, role: 'business' },
      params: { id: '12' }
    }, res)

    assert.equal(res.statusCode, 204)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Promotion controllers reject invalid IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid ID reached database')
    })

    const controllers = [
      getPromotionById,
      updatePromotion,
      deletePromotion,
      getPromotionsByGym
    ]

    for (const controller of controllers) {
      for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
        const res = mockResponse()

        await controller({
          user: { user_id: 7, role: 'business' },
          params: { id },
          body: { title: 'Updated title' }
        }, res)

        assert.equal(res.statusCode, 400)
      }
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Promotion retrieval hides internal database errors', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw new Error('Sensitive promotion database details')
    })

    const res = mockResponse()

    await getPromotions({}, res)

    assert.equal(res.statusCode, 500)
    assert.deepEqual(res.body, {
      error: 'Internal server error'
    })
  })


  // ======================================================
  // BATCH 5: REVIEW AND TRAINER BOOKING SECURITY TESTS
  // ======================================================

  test('Review creation prevents identity spoofing', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.deepEqual(params, [7, 5, 4, 'Great gym'])
      assert.ok(!sql.includes('created_at'))

      return {
        rows: [{ user_id: 7, gym_id: 5, rating: 4 }]
      }
    })

    const res = mockResponse()

    await createReview({
      user: { user_id: 7, role: 'visitor' },
      body: {
        user_id: 999,
        gym_id: 5,
        rating: 4,
        comment: 'Great gym',
        created_at: '2000-01-01'
      }
    }, res)

    assert.equal(res.statusCode, 201)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Review creation rejects invalid ratings and malformed bodies', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid review reached database')
    })

    const bodies = [
      null,
      [],
      {},
      { gym_id: 5, rating: 0 },
      { gym_id: 5, rating: 6 },
      { gym_id: 5, rating: 2.5 },
      { gym_id: 5, rating: '4' },
      { gym_id: -1, rating: 4 },
      { gym_id: 5, rating: 4, comment: 123 }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await createReview({
        user: { user_id: 7 },
        body
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Reviews reject unsafe or invalid photo URLs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid URL reached database')
    })

    const urls = [
      'javascript:alert(1)',
      'data:text/html,test',
      'file:///etc/passwd',
      'not-a-url',
      'https://example.com/' + 'x'.repeat(500)
    ]

    for (const photo_url of urls) {
      const res = mockResponse()

      await createReview({
        user: { user_id: 7 },
        body: { gym_id: 5, rating: 4, photo_url }
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('User cannot update another user review', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Unauthorized update reached database')
    })

    const res = mockResponse()

    await updateReview({
      user: { user_id: 7 },
      params: { userId: '999', gymId: '5' },
      body: { rating: 1 }
    }, res)

    assert.equal(res.statusCode, 403)
    assert.equal(query.mock.callCount(), 0)
  })

  test('User can update own review without changing protected fields', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE user_id = \$2/)
      assert.match(sql, /AND gym_id = \$3/)
      assert.deepEqual(params, [5, 7, '5'])

      return {
        rows: [{ user_id: 7, gym_id: 5, rating: 5 }]
      }
    })

    const res = mockResponse()

    await updateReview({
      user: { user_id: 7 },
      params: { userId: '7', gymId: '5' },
      body: {
        rating: 5,
        user_id: 999,
        gym_id: 999,
        created_at: '2000-01-01'
      }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Review updates reject protected-field-only requests', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid update reached database')
    })

    const res = mockResponse()

    await updateReview({
      user: { user_id: 7 },
      params: { userId: '7', gymId: '5' },
      body: { user_id: 999, gym_id: 999 }
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(query.mock.callCount(), 0)
  })

  test('User cannot delete another user review', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Unauthorized deletion reached database')
    })

    const res = mockResponse()

    await deleteReview({
      user: { user_id: 7 },
      params: { userId: '999', gymId: '5' }
    }, res)

    assert.equal(res.statusCode, 403)
    assert.equal(query.mock.callCount(), 0)
  })

  test('User can delete own review', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE user_id = \$1 AND gym_id = \$2/)
      assert.deepEqual(params, [7, '5'])

      return { rowCount: 1 }
    })

    const res = mockResponse()

    await deleteReview({
      user: { user_id: 7 },
      params: { userId: '7', gymId: '5' }
    }, res)

    assert.equal(res.statusCode, 204)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Review controllers reject invalid IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid ID reached database')
    })

    for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
      for (const controller of [getReview, updateReview, deleteReview]) {
        for (const params of [
          { userId: id, gymId: '5' },
          { userId: '7', gymId: id }
        ]) {
          const res = mockResponse()

          await controller({
            user: { user_id: 7 },
            params,
            body: { rating: 4 }
          }, res)

          assert.equal(res.statusCode, 400)
        }
      }

      const res = mockResponse()

      await getReviewsByGym({
        params: { id }
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Duplicate review creation returns a safe conflict response', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw Object.assign(new Error('Internal constraint details'), {
        code: '23505'
      })
    })

    const res = mockResponse()

    await createReview({
      user: { user_id: 7 },
      body: { gym_id: 5, rating: 4 }
    }, res)

    assert.equal(res.statusCode, 409)
    assert.ok(!JSON.stringify(res.body).includes('Internal constraint'))
  })

  test('Public review retrieval hides internal database errors', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw new Error('Sensitive database details')
    })

    const res = mockResponse()

    await getReviews({}, res)

    assert.equal(res.statusCode, 500)
    assert.deepEqual(res.body, {
      error: 'Internal server error'
    })
  })

  test('Public gym review retrieval preserves existing service', async (t) => {
    const reviews = [
      { user_id: 7, gym_id: 5, rating: 4, username: 'tester' }
    ]

    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /JOIN users/)
      assert.deepEqual(params, ['5'])

      return { rows: reviews }
    })

    const res = mockResponse()

    await getReviewsByGym({
      params: { id: '5' }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.body, reviews)
    assert.equal(query.mock.callCount(), 1)
  })

  // ======================================================
  // TRAINER BOOKING TESTS
  // ======================================================

  const validBookingBody = () => ({
    client_id: 8,
    gym_id: 5,
    session_start: new Date(
      Date.now() + 86400000
    ).toISOString(),
    duration_min: 60,
    price: 100
  })

  test('Booking lists are restricted to authenticated participants', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE trainer_id = \$1 OR client_id = \$1/)
      assert.deepEqual(params, [7])

      return { rows: [{ booking_id: 1 }] }
    })

    const res = mockResponse()

    await getTrainerBookings({
      user: { user_id: 7 }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Unrelated users cannot retrieve private bookings', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND \(trainer_id = \$2 OR client_id = \$2\)/)
      assert.deepEqual(params, ['12', 7])

      return { rows: [] }
    })

    const res = mockResponse()

    await getTrainerBookingById({
      user: { user_id: 7 },
      params: { id: '12' }
    }, res)

    assert.equal(res.statusCode, 404)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Non-trainers cannot create bookings', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Unauthorized creation reached database')
    })

    for (const role of [
      'visitor', 'business', 'developer', 'municipal_admin'
    ]) {
      const res = mockResponse()

      await createTrainerBooking({
        user: { user_id: 7, role },
        body: validBookingBody()
      }, res)

      assert.equal(res.statusCode, 403)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Booking creation controls trainer identity and platform fee', async (t) => {
    const body = {
      ...validBookingBody(),
      trainer_id: 999,
      platform_fee: 0,
      booking_id: 999,
      status: 'completed'
    }

    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.ok(!sql.includes('booking_id'))
      assert.ok(!sql.includes('status'))

      assert.deepEqual(params, [
        7,
        8,
        5,
        body.session_start,
        60,
        100,
        '15.00'
      ])

      return {
        rows: [{
          booking_id: 1,
          trainer_id: 7,
          platform_fee: '15.00',
          status: 'booked'
        }]
      }
    })

    const res = mockResponse()

    await createTrainerBooking({
      user: { user_id: 7, role: 'trainer' },
      body
    }, res)

    assert.equal(res.statusCode, 201)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Booking commission is rounded to the nearest cent', async (t) => {
    t.mock.method(pool, 'query', async (sql, params) => {
      assert.equal(params[5], 19.99)
      assert.equal(params[6], '3.00')

      return { rows: [{ booking_id: 1 }] }
    })

    const res = mockResponse()

    await createTrainerBooking({
      user: { user_id: 7, role: 'trainer' },
      body: {
        ...validBookingBody(),
        price: 19.99
      }
    }, res)

    assert.equal(res.statusCode, 201)
  })

  test('Booking creation rejects invalid data', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid booking reached database')
    })

    const bodies = [
      null,
      [],
      {},
      { ...validBookingBody(), client_id: 7 },
      { ...validBookingBody(), client_id: -1 },
      { ...validBookingBody(), gym_id: 0 },
      { ...validBookingBody(), duration_min: 0 },
      { ...validBookingBody(), duration_min: 1.5 },
      { ...validBookingBody(), price: -1 },
      { ...validBookingBody(), price: 10.999 },
      { ...validBookingBody(), price: 1000000 },
      { ...validBookingBody(), session_start: 'invalid' },
      { ...validBookingBody(), session_start: '2000-01-01T12:00:00Z' },
      { ...validBookingBody(), session_start: '2099-02-30T12:00:00Z' },
      { ...validBookingBody(), session_start: '2099-01-01T24:00:00Z' },
      { ...validBookingBody(), session_start: '2099-01-01T12:00:00' }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await createTrainerBooking({
        user: { user_id: 7, role: 'trainer' },
        body
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Clients cannot complete trainer bookings', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Unauthorized completion reached database')
    })

    const res = mockResponse()

    await updateTrainerBooking({
      user: { user_id: 8, role: 'visitor' },
      params: { id: '12' },
      body: { status: 'completed' }
    }, res)

    assert.equal(res.statusCode, 403)
    assert.equal(query.mock.callCount(), 0)
  })

  test('Booking completion is scoped to assigned trainer and started session', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND status = 'booked'/)
      assert.match(sql, /trainer_id = \$3/)
      assert.match(sql, /session_start <= now\(\)/)
      assert.deepEqual(params, ['completed', '12', 7])

      return {
        rows: [{ booking_id: 12, status: 'completed' }]
      }
    })

    const res = mockResponse()

    await updateTrainerBooking({
      user: { user_id: 7, role: 'trainer' },
      params: { id: '12' },
      body: {
        status: 'completed',
        price: 0,
        platform_fee: 0,
        trainer_id: 999,
        client_id: 999
      }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Booking cancellation is restricted to participants and booked status', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND status = 'booked'/)
      assert.match(sql, /\(trainer_id = \$3 OR client_id = \$3\)/)
      assert.deepEqual(params, ['cancelled', '12', 8])

      return {
        rows: [{ booking_id: 12, status: 'cancelled' }]
      }
    })

    const res = mockResponse()

    await updateTrainerBooking({
      user: { user_id: 8, role: 'visitor' },
      params: { id: '12' },
      body: { status: 'cancelled' }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Booking updates reject invalid transitions and financial-only changes', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Invalid transition reached database')
    })

    const bodies = [
      null,
      [],
      {},
      { status: 'booked' },
      { status: 'invalid' },
      { price: 0 },
      { platform_fee: 0 },
      { trainer_id: 999 },
      { client_id: 999 }
    ]

    for (const body of bodies) {
      const res = mockResponse()

      await updateTrainerBooking({
        user: { user_id: 7, role: 'trainer' },
        params: { id: '12' },
        body
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Unavailable or unauthorized booking transitions return 404', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /AND status = 'booked'/)
      assert.deepEqual(params, ['cancelled', '12', 999])

      return { rows: [] }
    })

    const res = mockResponse()

    await updateTrainerBooking({
      user: { user_id: 999, role: 'visitor' },
      params: { id: '12' },
      body: { status: 'cancelled' }
    }, res)

    assert.equal(res.statusCode, 404)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Permanent booking deletion is prohibited', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Booking deletion reached database')
    })

    for (const role of [
      'visitor', 'trainer', 'developer',
      'municipal_admin', 'business'
    ]) {
      const res = mockResponse()

      await deleteTrainerBooking({
        user: { user_id: 7, role },
        params: { id: '12' }
      }, res)

      assert.equal(res.statusCode, 403)
    }

    assert.equal(query.mock.callCount(), 0)
  })


  // ======================================================
  // BATCH 6: REPORT AND CHATBOT SECURITY TESTS
  // ======================================================

  test('Developer is granted financial report access', () => {
    const res = mockResponse()
    let called = false

    requireRole('developer')(
      { user: { role: 'developer' } },
      res,
      () => { called = true }
    )

    assert.equal(called, true)
  })

  test('Non-developers are denied financial report access', () => {
    for (const role of [
      'visitor', 'municipal_admin', 'trainer', 'business'
    ]) {
      const res = mockResponse()

      requireRole('developer')(
        { user: { role } },
        res,
        () => assert.fail('Unauthorized report access')
      )

      assert.equal(res.statusCode, 403)
    }
  })

  test('Municipal admins and developers can access municipal reports', () => {
    for (const role of ['municipal_admin', 'developer']) {
      const res = mockResponse()
      let called = false

      requireRole('municipal_admin', 'developer')(
        { user: { role } },
        res,
        () => { called = true }
      )

      assert.equal(called, true)
    }
  })

  test('Other roles cannot access municipal reports', () => {
    for (const role of ['visitor', 'trainer', 'business']) {
      const res = mockResponse()

      requireRole('municipal_admin', 'developer')(
        { user: { role } },
        res,
        () => assert.fail('Unauthorized report access')
      )

      assert.equal(res.statusCode, 403)
    }
  })

  test('Equipment demand is scoped to authenticated municipality', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE g.municipal_id = \$1/)
      assert.deepEqual(params, [3])

      return {
        rows: [{ city: 'New York', total_units: 10 }]
      }
    })

    const res = mockResponse()

    await getEquipmentDemandReport({
      user: {
        role: 'municipal_admin',
        municipal_id: 3
      },
      query: { municipal_id: 999 }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Developer can retrieve global equipment demand', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.ok(!sql.includes('WHERE g.municipal_id'))
      assert.deepEqual(params, [])

      return { rows: [] }
    })

    const res = mockResponse()

    await getEquipmentDemandReport({
      user: { role: 'developer' }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(query.mock.callCount(), 1)
  })

  test('Municipal reports reject missing or invalid municipality assignments', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Unauthorized report reached database')
    })

    for (const municipal_id of [
      null, undefined, 0, -1, 'invalid', 2147483648
    ]) {
      for (const controller of [
        getEquipmentDemandReport, exportGymsCsv
      ]) {
        const res = mockResponse()

        await controller({
          user: {
            role: 'municipal_admin',
            municipal_id
          }
        }, res)

        assert.equal(res.statusCode, 403)
      }
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Municipal report controllers deny unrelated roles', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      assert.fail('Unauthorized report reached database')
    })

    for (const role of ['visitor', 'trainer', 'business']) {
      for (const controller of [
        getEquipmentDemandReport, exportGymsCsv
      ]) {
        const res = mockResponse()

        await controller({
          user: { role, municipal_id: 3 }
        }, res)

        assert.equal(res.statusCode, 403)
      }
    }

    assert.equal(query.mock.callCount(), 0)
  })

  test('Report controllers hide internal database errors', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw new Error('Sensitive database connection details')
    })

    for (const controller of [
      getCommissionReport,
      getPromotionRevenueReport,
      getPlanTierReport,
      getEquipmentDemandReport,
      exportGymsCsv
    ]) {
      const res = mockResponse()

      await controller({
        user: { role: 'developer' }
      }, res)

      assert.equal(res.statusCode, 500)
      assert.deepEqual(res.body, {
        error: 'Internal server error'
      })
    }
  })

  // CSV-specific mock response
  function mockCsvResponse() {
    const res = mockResponse()

    res.headers = {}

    res.setHeader = function (name, value) {
      this.headers[name.toLowerCase()] = value
      return this
    }

    res.send = function (data) {
      this.body = data
      return this
    }

    return res
  }

  test('Municipal CSV exports are scoped to assigned municipality', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.match(sql, /WHERE g.municipal_id = \$1/)
      assert.deepEqual(params, [3])

      return {
        rows: [{ gym_id: 5, name: 'Test Gym' }],
        fields: [{ name: 'gym_id' }, { name: 'name' }]
      }
    })

    const res = mockCsvResponse()

    await exportGymsCsv({
      user: {
        role: 'municipal_admin',
        municipal_id: 3
      },
      query: { municipal_id: 999 }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(res.body, 'gym_id,name\r\n5,Test Gym')
    assert.equal(query.mock.callCount(), 1)
  })

  test('Developer CSV export preserves global access and safe headers', async (t) => {
    const query = t.mock.method(pool, 'query', async (sql, params) => {
      assert.ok(!sql.includes('WHERE g.municipal_id'))
      assert.deepEqual(params, [])

      return {
        rows: [],
        fields: [{ name: 'gym_id' }]
      }
    })

    const res = mockCsvResponse()

    await exportGymsCsv({
      user: { role: 'developer' }
    }, res)

    assert.equal(res.statusCode, 200)

    assert.equal(
      res.headers['content-type'],
      'text/csv; charset=utf-8'
    )

    assert.equal(
      res.headers['content-disposition'],
      'attachment; filename="fitmap-gyms.csv"'
    )

    assert.equal(
      res.headers['cache-control'],
      'no-store'
    )

    assert.equal(query.mock.callCount(), 1)
  })

  test('CSV export neutralizes potentially dangerous formulas', async (t) => {
    const values = [
      '=1+1',
      '+1+1',
      '-1+1',
      '@SUM(1)',
      '  =1+1',
      '\t=1+1',
      '＝1+1'
    ]

    t.mock.method(pool, 'query', async () => ({
      rows: values.map(name => ({ name })),
      fields: [{ name: 'name' }]
    }))

    const res = mockCsvResponse()

    await exportGymsCsv({
      user: { role: 'developer' }
    }, res)

    assert.equal(res.statusCode, 200)

    const lines = res.body.split('\r\n')

    for (let i = 0; i < values.length; i++) {
      assert.equal(lines[i + 1], "'" + values[i])
    }
  })

  test('CSV export preserves normal escaping and numeric values', async (t) => {
    t.mock.method(pool, 'query', async () => ({
      rows: [{
        name: 'Gym, "Central"',
        quantity: -5,
        description: 'First line\nSecond line',
        optional: null
      }],
      fields: [
        { name: 'name' },
        { name: 'quantity' },
        { name: 'description' },
        { name: 'optional' }
      ]
    }))

    const res = mockCsvResponse()

    await exportGymsCsv({
      user: { role: 'developer' }
    }, res)

    assert.equal(res.statusCode, 200)

    assert.equal(
      res.body,
      'name,quantity,description,optional\r\n' +
      '"Gym, ""Central""",-5,"First line\nSecond line",'
    )
  })

  // ======================================================
  // CHATBOT SECURITY TESTS
  // ======================================================

  test('Chat accepts valid messages without calling a real AI provider', async (t) => {
    const generate = t.mock.fn(async () => ({
      reply: 'Test response',
      gyms: [],
      history: []
    }))

    const handler = createChatHandler(generate)
    const res = mockResponse()

    await handler({
      body: { message: '  Find outdoor gyms  ' }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.reply, 'Test response')
    assert.equal(generate.mock.callCount(), 1)

    assert.deepEqual(
      generate.mock.calls[0].arguments,
      ['Find outdoor gyms', [], undefined]
    )
  })

  test('Chat rejects malformed request bodies', async (t) => {
    const generate = t.mock.fn(async () => {})
    const handler = createChatHandler(generate)

    for (const body of [
      undefined, null, [], 'message', 123
    ]) {
      const res = mockResponse()

      await handler({ body }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(generate.mock.callCount(), 0)
  })

  test('Chat rejects empty and oversized messages', async (t) => {
    const generate = t.mock.fn(async () => {})
    const handler = createChatHandler(generate)

    for (const message of [
      undefined,
      null,
      123,
      '',
      '   ',
      'x'.repeat(2001)
    ]) {
      const res = mockResponse()

      await handler({
        body: { message }
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(generate.mock.callCount(), 0)
  })

  test('Chat accepts a message at the configured length limit', async (t) => {
    const generate = t.mock.fn(async () => ({
      reply: 'Accepted'
    }))

    const handler = createChatHandler(generate)
    const res = mockResponse()

    await handler({
      body: { message: 'x'.repeat(2000) }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(generate.mock.callCount(), 1)
  })

  test('Chat rejects malformed conversation history', async (t) => {
    const generate = t.mock.fn(async () => {})
    const handler = createChatHandler(generate)

    const histories = [
      null,
      {},
      'history',
      [null],
      [{ role: 'system', parts: [{ text: 'test' }] }],
      [{ role: 'user', parts: [] }],
      [{ role: 'user', parts: 'test' }],
      [{ role: 'user', parts: [null] }],
      [{ role: 'model', parts: [123] }]
    ]

    for (const history of histories) {
      const res = mockResponse()

      await handler({
        body: { message: 'Hello', history }
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(generate.mock.callCount(), 0)
  })

  test('Chat rejects excessive conversation history entries', async (t) => {
    const generate = t.mock.fn(async () => {})
    const handler = createChatHandler(generate)

    const history = Array.from(
      { length: 31 },
      () => ({
        role: 'user',
        parts: [{ text: 'Hello' }]
      })
    )

    const res = mockResponse()

    await handler({
      body: { message: 'Hello', history }
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(generate.mock.callCount(), 0)
  })

  test('Chat rejects oversized conversation history', async (t) => {
    const generate = t.mock.fn(async () => {})
    const handler = createChatHandler(generate)
    const res = mockResponse()

    await handler({
      body: {
        message: 'Hello',
        history: [{
          role: 'user',
          parts: [{ text: 'x'.repeat(65537) }]
        }]
      }
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(generate.mock.callCount(), 0)
  })

  test('Chat preserves Gemini function-call conversation history', async (t) => {
    const history = [
      {
        role: 'user',
        parts: [{ text: 'Find a gym' }]
      },
      {
        role: 'model',
        parts: [{
          functionCall: {
            name: 'search_gyms',
            args: { city: 'New York' }
          }
        }]
      },
      {
        role: 'user',
        parts: [{
          functionResponse: {
            name: 'search_gyms',
            response: { result: [] }
          }
        }]
      },
      {
        role: 'model',
        parts: [{ text: 'No gyms found' }]
      }
    ]

    const generate = t.mock.fn(async () => ({
      reply: 'Test response'
    }))

    const handler = createChatHandler(generate)
    const res = mockResponse()

    await handler({
      body: { message: 'Try again', history }
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(generate.mock.callCount(), 1)

    assert.deepEqual(
      generate.mock.calls[0].arguments[1],
      history
    )
  })

  test('Chat rejects invalid location coordinates', async (t) => {
    const generate = t.mock.fn(async () => {})
    const handler = createChatHandler(generate)

    const locations = [
      {},
      [],
      'New York',
      { lat: 91, lng: 0 },
      { lat: -91, lng: 0 },
      { lat: 0, lng: 181 },
      { lat: 0, lng: -181 },
      { lat: '40.7', lng: -74 },
      { lat: Infinity, lng: 0 }
    ]

    for (const location of locations) {
      const res = mockResponse()

      await handler({
        body: { message: 'Find gyms', location }
      }, res)

      assert.equal(res.statusCode, 400)
    }

    assert.equal(generate.mock.callCount(), 0)
  })

  test('Chat forwards only approved location fields', async (t) => {
    const generate = t.mock.fn(async () => ({
      reply: 'Test response'
    }))

    const handler = createChatHandler(generate)
    const res = mockResponse()

    await handler({
      body: {
        message: 'Find gyms',
        location: {
          lat: 40.7,
          lng: -74,
          user_id: 999,
          role: 'developer'
        }
      }
    }, res)

    assert.equal(res.statusCode, 200)

    assert.deepEqual(
      generate.mock.calls[0].arguments[2],
      { lat: 40.7, lng: -74 }
    )
  })

  test('Chat hides sensitive AI provider errors', async (t) => {
    const generate = t.mock.fn(async () => {
      throw new Error('Sensitive API credentials and provider details')
    })

    const handler = createChatHandler(generate)
    const res = mockResponse()

    await handler({
      body: { message: 'Hello' }
    }, res)

    assert.equal(res.statusCode, 500)

    assert.deepEqual(res.body, {
      error: 'Unable to generate a chat response'
    })

    assert.equal(generate.mock.callCount(), 1)
  })


  //
  // Batch 7: User account security
  //

  test('Users cannot modify protected account fields', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be called');
    });

    for (const field of [
      'user_id',
      'role',
      'municipal_id',
      'password',
      'password_hash',
      'created_at'
    ]) {
      const req = {
        user: { user_id: 5, role: 'visitor' },
        params: { id: '5' },
        body: { [field]: 'unauthorized' }
      };

      const res = mockResponse();

      await updateUser(req, res);

      assert.equal(res.statusCode, 403);
    }

    assert.equal(query.mock.callCount(), 0);
  });

  test('User updates reject invalid profile data', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be called');
    });

    for (const body of [
      null,
      [],
      {},
      { username: '' },
      { username: '   ' },
      { username: 'a'.repeat(51) },
      { username: 123 },
      { email: 'invalid-email' },
      { email: null }
    ]) {
      const res = mockResponse();

      await updateUser({
        user: { user_id: 5 },
        params: { id: '5' },
        body
      }, res);

      assert.equal(res.statusCode, 400);
    }

    assert.equal(query.mock.callCount(), 0);
  });

  test('User updates normalize profile fields', async (t) => {
    t.mock.method(pool, 'query', async (sql, params) => {
      assert.deepEqual(params, [
        'UpdatedName',
        'user@example.com',
        5
      ]);

      assert.doesNotMatch(sql, /password_hash/);

      return {
        rows: [{
          user_id: 5,
          username: 'UpdatedName',
          email: 'user@example.com'
        }]
      };
    });

    const res = mockResponse();

    await updateUser({
      user: { user_id: 5 },
      params: { id: '5' },
      body: {
        username: ' UpdatedName ',
        email: ' USER@EXAMPLE.COM '
      }
    }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.email, 'user@example.com');
  });

  test('User retrieval excludes password hashes', async (t) => {
    t.mock.method(pool, 'query', async (sql) => {
      assert.doesNotMatch(sql, /password_hash/);
      assert.doesNotMatch(sql, /SELECT\s+\*/i);

      return {
        rows: [{ user_id: 5, username: 'visitor' }]
      };
    });

    const res = mockResponse();

    await getUsers({}, res);

    assert.equal(res.statusCode, 200);
    assert.equal('password_hash' in res.body[0], false);
  });

  test('User retrieval uses authenticated identity', async (t) => {
    t.mock.method(pool, 'query', async (sql, params) => {
      assert.deepEqual(params, [5]);

      return { rows: [{ user_id: 5 }] };
    });

    const res = mockResponse();

    await getUserById({
      user: { user_id: 5 },
      params: { id: '5' }
    }, res);

    assert.equal(res.statusCode, 200);
  });

  test('Users cannot access another account', () => {
    const res = mockResponse();

    let called = false;

    requireSelf({
      user: { user_id: 5 },
      params: { id: '9' }
    }, res, () => {
      called = true;
    });

    assert.equal(res.statusCode, 403);
    assert.equal(called, false);
  });

  test('User controllers reject invalid IDs', async (t) => {
    const query = t.mock.method(pool, 'query', async () => {
      throw new Error('Database should not be called');
    });

    for (const controller of [
      getUserById,
      updateUser,
      deleteUser
    ]) {
      const res = mockResponse();

      await controller({
        user: { user_id: 5 },
        params: { id: 'invalid' },
        body: { username: 'ValidName' }
      }, res);

      assert.equal(res.statusCode, 400);
    }

    assert.equal(query.mock.callCount(), 0);
  });

  test('Account deletion destroys the current session', async (t) => {
    t.mock.method(pool, 'query', async (sql, params) => {
      assert.deepEqual(params, [5]);
      return { rowCount: 1 };
    });

    let destroyed = false;
    let cleared = false;

    const res = mockResponse();

    res.clearCookie = (name) => {
      assert.equal(name, 'fitmap.sid');
      cleared = true;
      return res;
    };

    await deleteUser({
      user: { user_id: 5 },
      params: { id: '5' },
      session: {
        destroy(callback) {
          destroyed = true;
          callback(null);
        }
      }
    }, res);

    assert.equal(res.statusCode, 204);
    assert.equal(destroyed, true);
    assert.equal(cleared, true);
  });

  test('Account deletion handles related record conflicts', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw Object.assign(new Error('Sensitive details'), {
        code: '23503'
      });
    });

    const res = mockResponse();

    await deleteUser({
      user: { user_id: 5 },
      params: { id: '5' }
    }, res);

    assert.equal(res.statusCode, 409);
    assert.doesNotMatch(
      JSON.stringify(res.body),
      /Sensitive details/
    );
  });

  test('User controllers hide internal database errors', async (t) => {
    t.mock.method(pool, 'query', async () => {
      throw new Error('Sensitive database credentials');
    });

    const res = mockResponse();

    await getUsers({}, res);

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.error, 'Internal server error');
  });


//
// Batch 7: Authentication security
//

test('Registration rejects malformed request bodies', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const body of [undefined, null, [], 'invalid']) {
    const res = mockResponse();

    await register({ body }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Registration prevents privilege escalation', async (t) => {
  t.mock.method(bcrypt, 'hash', async (password, rounds) => {
    assert.equal(rounds, 12);
    return 'mock-password-hash';
  });

  t.mock.method(pool, 'query', async (sql, params) => {
    assert.match(sql, /'visitor'/);

    assert.deepEqual(params, [
      'NewUser',
      'user@example.com',
      'mock-password-hash'
    ]);

    return {
      rows: [{
        user_id: 5,
        username: 'NewUser',
        email: 'user@example.com',
        role: 'visitor',
        municipal_id: null,
        password_hash: 'mock-password-hash'
      }]
    };
  });

  const res = mockResponse();

  await register({
    body: {
      username: 'NewUser',
      email: 'USER@EXAMPLE.COM',
      password: 'SecurePassword123',
      role: 'developer',
      municipal_id: 999
    }
  }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.user.role, 'visitor');
  assert.equal(res.body.user.municipal_id, null);
  assert.equal('password_hash' in res.body.user, false);
});

test('Registration rejects invalid credentials', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const body of [
    { username: '', email: 'a@example.com', password: 'SecurePassword123' },
    { username: 'ValidUser', email: 'invalid', password: 'SecurePassword123' },
    { username: 'ValidUser', email: 'a@example.com', password: 'short' },
    { username: 'ValidUser', email: 'a@example.com', password: 'a'.repeat(73) }
  ]) {
    const res = mockResponse();

    await register({ body }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Login rejects malformed credentials', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const body of [
    undefined,
    null,
    [],
    {},
    { email: 'invalid', password: 'password' },
    { email: 'a@example.com', password: '' },
    { email: 'a@example.com', password: 'a'.repeat(73) }
  ]) {
    const res = mockResponse();

    await login({ body }, res, assert.fail);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Login regenerates the session and hides password hashes', async (t) => {
  t.mock.method(bcrypt, 'compare', async () => true);

  t.mock.method(pool, 'query', async (sql, params) => {
    assert.deepEqual(params, ['user@example.com']);

    return {
      rows: [{
        user_id: 5,
        username: 'NewUser',
        email: 'user@example.com',
        role: 'visitor',
        municipal_id: null,
        password_hash: 'mock-hash'
      }]
    };
  });

  let regenerated = false;
  let saved = false;

  const req = {
    body: {
      email: ' USER@EXAMPLE.COM ',
      password: 'SecurePassword123'
    },
    session: {
      regenerate(callback) {
        regenerated = true;
        callback(null);
      },
      save(callback) {
        saved = true;
        callback(null);
      }
    }
  };

  const res = mockResponse();

  await login(req, res, assert.fail);

  assert.equal(regenerated, true);
  assert.equal(saved, true);
  assert.equal(req.session.userId, 5);
  assert.equal(res.statusCode, 200);
  assert.equal('password_hash' in res.body.user, false);
});

test('Login rejects incorrect passwords', async (t) => {
  t.mock.method(bcrypt, 'compare', async () => false);

  t.mock.method(pool, 'query', async () => ({
    rows: [{ user_id: 5, password_hash: 'mock-hash' }]
  }));

  const res = mockResponse();

  await login({
    body: {
      email: 'user@example.com',
      password: 'IncorrectPassword'
    }
  }, res, assert.fail);

  assert.equal(res.statusCode, 401);
});

test('Authentication rejects sessions for deleted users', async (t) => {
  t.mock.method(pool, 'query', async () => ({
    rows: []
  }));

  const res = mockResponse();

  await requireAuth({
    session: { userId: 5 }
  }, res, assert.fail);

  assert.equal(res.statusCode, 401);
});

test('Authentication uses the current database role', async (t) => {
  t.mock.method(pool, 'query', async () => ({
    rows: [{
      user_id: 5,
      role: 'visitor',
      municipal_id: null
    }]
  }));

  const req = {
    session: {
      userId: 5,
      role: 'developer'
    }
  };

  let called = false;

  await requireAuth(req, mockResponse(), () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(req.user.role, 'visitor');
});


//
// Batch 7: Application security middleware
//

const mockSecurityRequest = (method, headers = {}) => ({
  method,
  path: '/api/users',
  get(name) {
    return headers[name.toLowerCase()];
  },
  is(type) {
    return headers['content-type'] === type;
  }
});

test('Security middleware applies protective headers', () => {
  const res = mockResponse();

  const headers = {};

  res.setHeader = (name, value) => {
    headers[name] = value;
  };

  let called = false;

  securityHeaders({
    path: '/api/users'
  }, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.equal(headers['Referrer-Policy'], 'no-referrer');
  assert.equal(headers['Cache-Control'], 'no-store');
});

test('Origin protection rejects unauthorized origins', () => {
  const res = mockResponse();

  protectOrigin(
    mockSecurityRequest('POST', {
      origin: 'https://unauthorized.invalid'
    }),
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 403);
});

test('Origin protection permits the configured frontend', () => {
  const origin =
    process.env.CLIENT_ORIGIN || 'http://localhost:5173';

  let called = false;

  protectOrigin(
    mockSecurityRequest('POST', {
      origin,
      'content-type': 'application/json',
      'content-length': '20'
    }),
    mockResponse(),
    () => {
      called = true;
    }
  );

  assert.equal(called, true);
});

test('Origin protection rejects cross-site browser requests', () => {
  const res = mockResponse();

  protectOrigin(
    mockSecurityRequest('DELETE', {
      'sec-fetch-site': 'cross-site'
    }),
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 403);
});

test('Origin protection rejects unexpected body formats', () => {
  const res = mockResponse();

  protectOrigin(
    mockSecurityRequest('POST', {
      'content-type': 'text/plain',
      'content-length': '20'
    }),
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 415);
});

test('Origin protection permits safe read requests', () => {
  let called = false;

  protectOrigin(
    mockSecurityRequest('GET'),
    mockResponse(),
    () => {
      called = true;
    }
  );

  assert.equal(called, true);
});

test('Central error handler sanitizes unexpected errors', () => {
  const res = mockResponse();

  handleApiError(
    new Error('Sensitive internal details'),
    {},
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 500);
  assert.equal(res.body.error, 'Internal server error');
});

test('Central error handler rejects malformed JSON', () => {
  const res = mockResponse();

  handleApiError(
    { type: 'entity.parse.failed' },
    {},
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 400);
});

test('Central error handler rejects oversized bodies', () => {
  const res = mockResponse();

  handleApiError(
    { type: 'entity.too.large' },
    {},
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 413);
});


//
// Batch 7: Resource validation and error handling
//

test('Gym creation rejects invalid fields', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const body of [
    null,
    {},
    { name: '' },
    { name: 'Gym', latitude: 91 },
    { name: 'Gym', longitude: -181 },
    { name: 'Gym', wheelchair_accessible: 'true' },
    { name: 'Gym', photo_url: 'javascript:alert(1)' }
  ]) {
    const res = mockResponse();

    await createGym({
      user: { municipal_id: 1 },
      body
    }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Gym controllers reject invalid IDs', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const controller of [
    getGymById,
    updateGym,
    deleteGym
  ]) {
    const res = mockResponse();

    await controller({
      user: { municipal_id: 1 },
      params: { id: 'invalid' },
      body: { name: 'Gym' }
    }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Nearby gym searches reject invalid coordinates and radius', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const params of [
    {},
    { lat: '', lng: '0' },
    { lat: '91', lng: '0' },
    { lat: '0', lng: '181' },
    { lat: '0', lng: '0', radius: '-1' },
    { lat: '0', lng: '0', radius: '51' }
  ]) {
    const res = mockResponse();

    await getGymsNearby({ query: params }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Equipment search rejects malformed filters', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const params of [
    {},
    { equipment: [] },
    { equipment: '   ' },
    { equipment: 'a'.repeat(101) },
    { equipment: 'Pull-up Bar', accessible: 'invalid' }
  ]) {
    const res = mockResponse();

    await filterEquipment({ query: params }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Inventory creation rejects invalid equipment data', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const body of [
    null,
    {},
    { gym_id: 0, equipment_type_id: 2 },
    { gym_id: 1, equipment_type_id: 2, quantity: -1 },
    { gym_id: 1, equipment_type_id: 2, quantity: 1.5 },
    { gym_id: 1, equipment_type_id: 2, condition: 'invalid' },
    { gym_id: 1, equipment_type_id: 2, last_updated: 'invalid' }
  ]) {
    const res = mockResponse();

    await createInventoryItem({
      user: { municipal_id: 1 },
      body
    }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Equipment types reject invalid field values', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const body of [
    null,
    {},
    { name: '' },
    { name: 'a'.repeat(101) },
    { name: 'Bar', category: 123 },
    { name: 'Bar', category: 'a'.repeat(51) }
  ]) {
    const res = mockResponse();

    await createEquipmentType({ body }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Equipment type controllers reject invalid IDs', async (t) => {
  const query = t.mock.method(pool, 'query', async () => {
    throw new Error('Database should not be called');
  });

  for (const controller of [
    getEquipmentTypeById,
    updateEquipmentType,
    deleteEquipmentType
  ]) {
    const res = mockResponse();

    await controller({
      params: { id: 'invalid' },
      body: { name: 'Bar' }
    }, res);

    assert.equal(res.statusCode, 400);
  }

  assert.equal(query.mock.callCount(), 0);
});

test('Resource controllers hide internal database errors', async (t) => {
  t.mock.method(pool, 'query', async () => {
    throw new Error('Sensitive database details');
  });

  for (const controller of [
    getGyms,
    getEquipmentTypes
  ]) {
    const res = mockResponse();

    await controller({}, res);

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.error, 'Internal server error');
  }
});
