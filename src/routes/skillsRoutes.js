const express = require('express');
const {
  isPlainObject,
  isNonEmptyString,
  isSafeKey,
  normalizeStringArray,
} = require('../utils/validation');

/**
 * Extracts a normalized non-empty array of skills from a string or array input.
 */
function parseSkillItems(value) {
  if (isNonEmptyString(value)) {
    return [value.trim()];
  }
  const normalized = normalizeStringArray(value);
  if (normalized && normalized.length > 0) {
    return normalized;
  }
  return null;
}

/**
 * Appends unique skills to the given category, creating it if absent.
 */
function mergeSkillsIntoCategory(skillsObj, category, items) {
  const existing = Object.hasOwn(skillsObj, category) ? skillsObj[category] : [];
  const merged = [...existing];
  for (const item of items) {
    if (!merged.includes(item)) {
      merged.push(item);
    }
  }
  skillsObj[category] = merged;
}

/**
 * Extracts a skill array from either an array body or `{ skills: [...] }`.
 */
function extractCategoryListPayload(body) {
  if (Array.isArray(body)) {
    return normalizeStringArray(body);
  }
  if (isPlainObject(body) && body.skills !== undefined) {
    return normalizeStringArray(body.skills);
  }
  return null;
}

/**
 * Creates Express router for /skills CRUD operations.
 */
function createSkillsRouter(store) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.status(200).json(store.getSkills());
  });

  router.get('/:category', (req, res) => {
    const { category } = req.params;
    const skills = store.getSkills();

    if (!Object.hasOwn(skills, category)) {
      return res.status(404).json({ error: 'Skill category not found' });
    }

    res.status(200).json(skills[category]);
  });

  router.post('/', (req, res) => {
    if (!isPlainObject(req.body) || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }

    const skills = store.getSkills();

    if ('category' in req.body) {
      if (!isSafeKey(req.body.category)) {
        return res.status(400).json({ error: 'Invalid skill category name' });
      }
      const items = parseSkillItems(req.body.skills ?? req.body.skill);
      if (!items) {
        return res.status(400).json({ error: 'skill or non-empty skills array is required' });
      }
      mergeSkillsIntoCategory(skills, req.body.category.trim(), items);
      return res.status(201).json(skills);
    }

    const entries = [];
    for (const [key, val] of Object.entries(req.body)) {
      if (!isSafeKey(key)) {
        return res.status(400).json({ error: `Invalid skill category name: ${key}` });
      }
      const items = parseSkillItems(val);
      if (!items) {
        return res.status(400).json({ error: `Invalid skills value for category '${key}'` });
      }
      entries.push([key.trim(), items]);
    }

    for (const [category, items] of entries) {
      mergeSkillsIntoCategory(skills, category, items);
    }

    res.status(201).json(skills);
  });

  router.post('/:category', (req, res) => {
    const category = req.params.category.trim();
    if (!isSafeKey(category)) {
      return res.status(400).json({ error: 'Invalid skill category name' });
    }

    const items = Array.isArray(req.body)
      ? parseSkillItems(req.body)
      : isPlainObject(req.body)
        ? parseSkillItems(req.body.skills ?? req.body.skill)
        : null;

    if (!items) {
      return res.status(400).json({ error: 'Provide skill string or non-empty skills array' });
    }

    const skills = store.getSkills();
    mergeSkillsIntoCategory(skills, category, items);
    res.status(201).json({ category, skills: skills[category] });
  });

  router.put('/', (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const replacement = {};
    for (const [key, val] of Object.entries(req.body)) {
      if (!isSafeKey(key)) {
        return res.status(400).json({ error: `Invalid skill category name: ${key}` });
      }
      const normalized = normalizeStringArray(val);
      if (normalized === null) {
        return res.status(400).json({ error: `Category '${key}' must be an array of strings` });
      }
      replacement[key.trim()] = [...new Set(normalized)];
    }

    const updated = store.setSkills(replacement);
    res.status(200).json(updated);
  });

  router.put('/:category', (req, res) => {
    const { category } = req.params;
    const skills = store.getSkills();

    if (!Object.hasOwn(skills, category)) {
      return res.status(404).json({ error: 'Skill category not found' });
    }

    const normalized = extractCategoryListPayload(req.body);
    if (normalized === null) {
      return res.status(400).json({ error: 'Provide an array of non-empty strings or { skills: [...] }' });
    }

    skills[category] = [...new Set(normalized)];
    res.status(200).json({ category, skills: skills[category] });
  });

  router.patch('/', (req, res) => {
    if (!isPlainObject(req.body) || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }

    const skills = store.getSkills();
    const updates = [];

    for (const [key, val] of Object.entries(req.body)) {
      if (!isSafeKey(key)) {
        return res.status(400).json({ error: `Invalid skill category name: ${key}` });
      }
      const normalized = isNonEmptyString(val) ? [val.trim()] : normalizeStringArray(val);
      if (normalized === null) {
        return res.status(400).json({ error: `Category '${key}' must be a string or array of strings` });
      }
      updates.push([key.trim(), [...new Set(normalized)]]);
    }

    for (const [category, items] of updates) {
      skills[category] = items;
    }

    res.status(200).json(skills);
  });

  router.patch('/:category', (req, res) => {
    const { category } = req.params;
    const skills = store.getSkills();

    if (!Object.hasOwn(skills, category)) {
      return res.status(404).json({ error: 'Skill category not found' });
    }

    if (isPlainObject(req.body) && ('oldSkill' in req.body || 'newSkill' in req.body)) {
      if (!isNonEmptyString(req.body.oldSkill) || !isNonEmptyString(req.body.newSkill)) {
        return res.status(400).json({ error: 'Both oldSkill and newSkill must be non-empty strings' });
      }
      const oldName = req.body.oldSkill.trim();
      const newName = req.body.newSkill.trim();
      const idx = skills[category].indexOf(oldName);
      if (idx === -1) {
        return res.status(404).json({ error: `Skill '${oldName}' not found in '${category}'` });
      }
      skills[category][idx] = newName;
      skills[category] = [...new Set(skills[category])];
      return res.status(200).json({ category, skills: skills[category] });
    }

    const normalized = extractCategoryListPayload(req.body);
    if (normalized === null) {
      return res.status(400).json({
        error: 'Provide { oldSkill, newSkill }, { skills: [...] }, or an array of skills',
      });
    }

    skills[category] = [...new Set(normalized)];
    res.status(200).json({ category, skills: skills[category] });
  });

  router.delete('/', (req, res) => {
    const skills = store.getSkills();
    if (Object.keys(skills).length === 0) {
      return res.status(404).json({ error: 'No skills found to delete' });
    }

    const deleted = skills;
    store.setSkills({});
    res.status(200).json({
      message: 'All skills deleted successfully',
      deleted,
    });
  });

  router.delete('/:category', (req, res) => {
    const { category } = req.params;
    const skills = store.getSkills();

    if (!Object.hasOwn(skills, category)) {
      return res.status(404).json({ error: 'Skill category not found' });
    }

    const deleted = skills[category];
    delete skills[category];
    res.status(200).json({
      message: `Skill category '${category}' deleted successfully`,
      deleted,
      skills,
    });
  });

  router.delete('/:category/:skill', (req, res) => {
    const { category, skill } = req.params;
    const skills = store.getSkills();

    if (!Object.hasOwn(skills, category)) {
      return res.status(404).json({ error: 'Skill category not found' });
    }

    const index = skills[category].indexOf(skill);
    if (index === -1) {
      return res.status(404).json({ error: 'Skill not found in category' });
    }

    skills[category].splice(index, 1);
    res.status(200).json({
      message: `Skill '${skill}' deleted from '${category}'`,
      skills,
    });
  });

  return router;
}

module.exports = { createSkillsRouter };
