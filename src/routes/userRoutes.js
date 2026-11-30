const express = require('express');
const { isPlainObject, isNonEmptyString, parsePositiveIntId } = require('../utils/validation');

const USER_STRING_FIELDS = ['firstName', 'lastName', 'role', 'email', 'location', 'bio'];
const USER_UPDATABLE_FIELDS = [...USER_STRING_FIELDS, 'age'];

/**
 * Validates a user payload for POST/PUT (full) or PATCH (partial) requests.
 */
function validateUserPayload(payload, { requireCoreFields }) {
  if (!isPlainObject(payload)) {
    return { error: 'Request body must be a JSON object' };
  }

  if (requireCoreFields) {
    if (!isNonEmptyString(payload.firstName) || !isNonEmptyString(payload.lastName)) {
      return { error: 'firstName and lastName are required non-empty strings' };
    }
  } else {
    const hasUpdatableField = USER_UPDATABLE_FIELDS.some((field) => payload[field] !== undefined);
    if (!hasUpdatableField) {
      return { error: 'At least one updatable user field must be provided' };
    }
    if (payload.firstName !== undefined && !isNonEmptyString(payload.firstName)) {
      return { error: 'firstName must be a non-empty string' };
    }
    if (payload.lastName !== undefined && !isNonEmptyString(payload.lastName)) {
      return { error: 'lastName must be a non-empty string' };
    }
  }

  for (const field of USER_STRING_FIELDS) {
    if (payload[field] !== undefined && typeof payload[field] !== 'string') {
      return { error: `${field} must be a string` };
    }
  }

  if (
    payload.age !== undefined &&
    (typeof payload.age !== 'number' || !Number.isFinite(payload.age) || payload.age < 0)
  ) {
    return { error: 'age must be a non-negative number' };
  }

  const sanitized = {};
  for (const field of USER_STRING_FIELDS) {
    if (payload[field] !== undefined) {
      sanitized[field] = payload[field].trim();
    }
  }
  if (payload.age !== undefined) {
    sanitized.age = payload.age;
  }

  return { data: sanitized };
}

/**
 * Resolves the current user, validating optional :id route parameter.
 */
function resolveExistingUser(store, req, res) {
  const user = store.getUser();

  if (req.params.id !== undefined) {
    const id = parsePositiveIntId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid user ID' });
      return null;
    }
    if (!user || user.id !== id) {
      res.status(404).json({ error: 'User not found' });
      return null;
    }
    return user;
  }

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return null;
  }

  return user;
}

/**
 * Creates Express router for /user CRUD operations.
 */
function createUserRouter(store) {
  const router = express.Router();

  const handleGet = (req, res) => {
    const user = resolveExistingUser(store, req, res);
    if (!user) return;
    res.status(200).json(user);
  };

  const handlePut = (req, res) => {
    const existing = resolveExistingUser(store, req, res);
    if (!existing) return;

    const { error, data } = validateUserPayload(req.body, { requireCoreFields: true });
    if (error) {
      return res.status(400).json({ error });
    }

    const updated = store.setUser({ id: existing.id, ...data });
    res.status(200).json(updated);
  };

  const handlePatch = (req, res) => {
    const existing = resolveExistingUser(store, req, res);
    if (!existing) return;

    const { error, data } = validateUserPayload(req.body, { requireCoreFields: false });
    if (error) {
      return res.status(400).json({ error });
    }

    const updated = store.setUser({ ...existing, ...data, id: existing.id });
    res.status(200).json(updated);
  };

  const handleDelete = (req, res) => {
    const existing = resolveExistingUser(store, req, res);
    if (!existing) return;

    store.setUser(null);
    res.status(200).json({
      message: 'User deleted successfully',
      user: existing,
    });
  };

  router.get('/', handleGet);
  router.get('/:id', handleGet);

  router.post('/', (req, res) => {
    const { error, data } = validateUserPayload(req.body, { requireCoreFields: true });
    if (error) {
      return res.status(400).json({ error });
    }

    const current = store.getUser();
    const created = store.setUser({ id: current ? current.id : 1, ...data });
    res.status(201).json(created);
  });

  router.put('/', handlePut);
  router.put('/:id', handlePut);

  router.patch('/', handlePatch);
  router.patch('/:id', handlePatch);

  router.delete('/', handleDelete);
  router.delete('/:id', handleDelete);

  return router;
}

module.exports = { createUserRouter };
