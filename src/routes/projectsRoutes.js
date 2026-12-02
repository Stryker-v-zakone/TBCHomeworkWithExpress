const Project = require('../models/Project');
const { isNonEmptyString, normalizeStringArray } = require('../utils/validation');
const { createCrudRouter } = require('./createCrudRouter');

const PROJECT_FIELDS = ['title', 'description', 'technologies', 'year', 'githubUrl'];

/**
 * Validates project payloads before sending to Mongoose.
 */
function validateProjectPayload(payload, { isPartial }) {
  if (!isPartial && !isNonEmptyString(payload.title)) {
    return 'Project title is required';
  }

  if (payload.title !== undefined && !isNonEmptyString(payload.title)) {
    return 'title must be a non-empty string';
  }

  if (payload.description !== undefined && typeof payload.description !== 'string') {
    return 'description must be a string';
  }

  if (payload.githubUrl !== undefined && typeof payload.githubUrl !== 'string') {
    return 'githubUrl must be a string';
  }

  if (
    payload.year !== undefined &&
    (!Number.isInteger(payload.year) || payload.year < 1900 || payload.year > 3000)
  ) {
    return 'year must be a valid integer year';
  }

  if (payload.technologies !== undefined) {
    const normalizedTech = normalizeStringArray(payload.technologies);
    if (normalizedTech === null) {
      return 'technologies must be an array of non-empty strings';
    }
    payload.technologies = normalizedTech;
  }

  return null;
}

/**
 * Creates Express router for /projects MongoDB CRUD operations.
 */
function createProjectsRouter() {
  return createCrudRouter({
    model: Project,
    resourceName: 'Project',
    allowedFields: PROJECT_FIELDS,
    validatePayload: validateProjectPayload,
  });
}

module.exports = { createProjectsRouter };
