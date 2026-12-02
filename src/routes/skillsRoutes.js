const Skill = require('../models/Skill');
const { isNonEmptyString } = require('../utils/validation');
const { createCrudRouter } = require('./createCrudRouter');

const SKILL_FIELDS = ['name', 'category', 'level'];

/**
 * Validates skill payloads before sending to Mongoose.
 */
function validateSkillPayload(payload, { isPartial }) {
  if (!isPartial) {
    if (!isNonEmptyString(payload.name) || !isNonEmptyString(payload.category)) {
      return 'name and category are required non-empty strings';
    }
  } else {
    if (payload.name !== undefined && !isNonEmptyString(payload.name)) {
      return 'name must be a non-empty string';
    }
    if (payload.category !== undefined && !isNonEmptyString(payload.category)) {
      return 'category must be a non-empty string';
    }
  }

  if (payload.level !== undefined && !isNonEmptyString(payload.level)) {
    return 'level must be a non-empty string';
  }

  return null;
}

/**
 * Creates Express router for /skills MongoDB CRUD operations.
 */
function createSkillsRouter() {
  return createCrudRouter({
    model: Skill,
    resourceName: 'Skill',
    allowedFields: SKILL_FIELDS,
    buildFilter: (req) => {
      if (isNonEmptyString(req.query.category)) {
        return { category: req.query.category.trim() };
      }
      return {};
    },
    validatePayload: validateSkillPayload,
  });
}

module.exports = { createSkillsRouter };
