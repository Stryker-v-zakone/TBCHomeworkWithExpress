const express = require('express');
const mongoose = require('mongoose');
const { isPlainObject } = require('../utils/validation');

/**
 * Validates and picks allowed fields from request body.
 */
function pickAllowedFields(body, allowedFields) {
  const picked = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      picked[field] = body[field];
    }
  }
  return picked;
}

/**
 * Validates a MongoDB ObjectId route parameter, writing a 400 response if invalid.
 */
function ensureValidObjectId(id, resourceName, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ error: `Invalid ${resourceName} ID` });
    return false;
  }
  return true;
}

/**
 * Creates a standardized Mongoose-backed CRUD router for a resource.
 */
function createCrudRouter({
  model,
  resourceName,
  allowedFields,
  buildFilter = () => ({}),
  validatePayload,
}) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const filter = buildFilter(req);
    const items = await model.find(filter).sort({ createdAt: 1, _id: 1 });
    res.status(200).json(items);
  });

  router.get('/:id', async (req, res) => {
    if (!ensureValidObjectId(req.params.id, resourceName, res)) return;

    const item = await model.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }

    res.status(200).json(item);
  });

  router.post('/', async (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const payload = pickAllowedFields(req.body, allowedFields);
    if (validatePayload) {
      const error = validatePayload(payload, { isPartial: false });
      if (error) {
        return res.status(400).json({ error });
      }
    }

    const created = await model.create(payload);
    res.status(201).json(created);
  });

  router.put('/:id', async (req, res) => {
    if (!ensureValidObjectId(req.params.id, resourceName, res)) return;

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const payload = pickAllowedFields(req.body, allowedFields);
    if (validatePayload) {
      const error = validatePayload(payload, { isPartial: false });
      if (error) {
        return res.status(400).json({ error });
      }
    }

    const existing = await model.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }

    const replacement = new model({
      ...payload,
      _id: existing._id,
      ...(existing.createdAt ? { createdAt: existing.createdAt } : {}),
    }).toObject();
    existing.overwrite(replacement);
    const updated = await existing.save();
    res.status(200).json(updated);
  });

  router.patch('/:id', async (req, res) => {
    if (!ensureValidObjectId(req.params.id, resourceName, res)) return;

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const payload = pickAllowedFields(req.body, allowedFields);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ error: `At least one updatable ${resourceName} field must be provided` });
    }

    if (validatePayload) {
      const error = validatePayload(payload, { isPartial: true });
      if (error) {
        return res.status(400).json({ error });
      }
    }

    const updated = await model.findByIdAndUpdate(
      req.params.id,
      { $set: payload },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }

    res.status(200).json(updated);
  });

  router.delete('/:id', async (req, res) => {
    if (!ensureValidObjectId(req.params.id, resourceName, res)) return;

    const deleted = await model.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }

    res.status(200).json({
      message: `${resourceName} deleted successfully`,
      data: deleted,
    });
  });

  return router;
}

module.exports = { createCrudRouter };
