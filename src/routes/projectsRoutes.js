const express = require('express');
const {
  isPlainObject,
  isNonEmptyString,
  parsePositiveIntId,
  normalizeStringArray,
} = require('../utils/validation');

const PROJECT_FIELDS = ['title', 'description', 'technologies', 'year', 'githubUrl'];

/**
 * Validates a project payload for POST/PUT (requireTitle=true) or PATCH (requireTitle=false).
 */
function validateProjectPayload(payload, { requireTitle }) {
  if (!isPlainObject(payload)) {
    return { error: 'Request body must be a JSON object' };
  }

  if (requireTitle) {
    if (!isNonEmptyString(payload.title)) {
      return { error: 'Project title is required' };
    }
  } else {
    const hasAnyField = PROJECT_FIELDS.some((field) => payload[field] !== undefined);
    if (!hasAnyField) {
      return { error: 'At least one project field must be provided' };
    }
    if (payload.title !== undefined && !isNonEmptyString(payload.title)) {
      return { error: 'title must be a non-empty string' };
    }
  }

  if (payload.description !== undefined && typeof payload.description !== 'string') {
    return { error: 'description must be a string' };
  }

  if (payload.githubUrl !== undefined && typeof payload.githubUrl !== 'string') {
    return { error: 'githubUrl must be a string' };
  }

  if (
    payload.year !== undefined &&
    (!Number.isInteger(payload.year) || payload.year < 1900 || payload.year > 3000)
  ) {
    return { error: 'year must be a valid integer year' };
  }

  let normalizedTech;
  if (payload.technologies !== undefined) {
    normalizedTech = normalizeStringArray(payload.technologies);
    if (normalizedTech === null) {
      return { error: 'technologies must be an array of non-empty strings' };
    }
  }

  const sanitized = {};
  if (payload.title !== undefined) sanitized.title = payload.title.trim();
  if (payload.description !== undefined) sanitized.description = payload.description.trim();
  if (normalizedTech !== undefined) sanitized.technologies = normalizedTech;
  if (payload.year !== undefined) sanitized.year = payload.year;
  if (payload.githubUrl !== undefined) sanitized.githubUrl = payload.githubUrl.trim();

  return { data: sanitized };
}

/**
 * Finds the index of a project by :id route param, writing 400 or 404 on failure.
 */
function findProjectIndex(store, req, res) {
  const id = parsePositiveIntId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid project ID' });
    return -1;
  }

  const index = store.getProjects().findIndex((project) => project.id === id);
  if (index === -1) {
    res.status(404).json({ error: 'Project not found' });
    return -1;
  }

  return index;
}

/**
 * Creates Express router for /projects CRUD operations.
 */
function createProjectsRouter(store) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.status(200).json(store.getProjects());
  });

  router.get('/:id', (req, res) => {
    const index = findProjectIndex(store, req, res);
    if (index === -1) return;
    res.status(200).json(store.getProjects()[index]);
  });

  router.post('/', (req, res) => {
    const { error, data } = validateProjectPayload(req.body, { requireTitle: true });
    if (error) {
      return res.status(400).json({ error });
    }

    const newProject = {
      id: store.allocateProjectId(),
      title: data.title,
      description: data.description ?? '',
      technologies: data.technologies ?? [],
      year: data.year ?? new Date().getFullYear(),
      githubUrl: data.githubUrl ?? '',
    };

    store.getProjects().push(newProject);
    res.status(201).json(newProject);
  });

  router.put('/:id', (req, res) => {
    const index = findProjectIndex(store, req, res);
    if (index === -1) return;

    const { error, data } = validateProjectPayload(req.body, { requireTitle: true });
    if (error) {
      return res.status(400).json({ error });
    }

    const projects = store.getProjects();
    const replaced = {
      id: projects[index].id,
      title: data.title,
      description: data.description ?? '',
      technologies: data.technologies ?? [],
      year: data.year ?? new Date().getFullYear(),
      githubUrl: data.githubUrl ?? '',
    };

    projects[index] = replaced;
    res.status(200).json(replaced);
  });

  router.patch('/:id', (req, res) => {
    const index = findProjectIndex(store, req, res);
    if (index === -1) return;

    const { error, data } = validateProjectPayload(req.body, { requireTitle: false });
    if (error) {
      return res.status(400).json({ error });
    }

    const projects = store.getProjects();
    const updated = {
      ...projects[index],
      ...data,
      id: projects[index].id,
    };

    projects[index] = updated;
    res.status(200).json(updated);
  });

  router.delete('/:id', (req, res) => {
    const index = findProjectIndex(store, req, res);
    if (index === -1) return;

    const [deleted] = store.getProjects().splice(index, 1);
    res.status(200).json({
      message: 'Project deleted successfully',
      project: deleted,
    });
  });

  return router;
}

module.exports = { createProjectsRouter };
