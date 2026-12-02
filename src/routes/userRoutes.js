const User = require('../models/User');
const { isNonEmptyString } = require('../utils/validation');
const { createCrudRouter } = require('./createCrudRouter');

const USER_FIELDS = ['firstName', 'lastName', 'age', 'role', 'email', 'location', 'bio'];
const USER_STRING_FIELDS = ['firstName', 'lastName', 'role', 'email', 'location', 'bio'];

/**
 * Validates user payloads before sending to Mongoose.
 */
function validateUserPayload(payload, { isPartial }) {
  if (!isPartial) {
    if (!isNonEmptyString(payload.firstName) || !isNonEmptyString(payload.lastName)) {
      return 'firstName and lastName are required non-empty strings';
    }
  } else {
    if (payload.firstName !== undefined && !isNonEmptyString(payload.firstName)) {
      return 'firstName must be a non-empty string';
    }
    if (payload.lastName !== undefined && !isNonEmptyString(payload.lastName)) {
      return 'lastName must be a non-empty string';
    }
  }

  for (const field of USER_STRING_FIELDS) {
    if (payload[field] !== undefined && typeof payload[field] !== 'string') {
      return `${field} must be a string`;
    }
  }

  if (
    payload.age !== undefined &&
    (typeof payload.age !== 'number' || !Number.isFinite(payload.age) || payload.age < 0)
  ) {
    return 'age must be a non-negative number';
  }

  return null;
}

/**
 * Creates Express router for /user MongoDB CRUD operations.
 */
function createUserRouter() {
  return createCrudRouter({
    model: User,
    resourceName: 'User',
    allowedFields: USER_FIELDS,
    validatePayload: validateUserPayload,
  });
}

module.exports = { createUserRouter };
