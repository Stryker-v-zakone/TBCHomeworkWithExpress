const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Returns true when the value is a non-null, non-array object.
 */
function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Returns true when the value is a string containing non-whitespace characters.
 */
function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Rejects empty keys and prototype-pollution property names.
 */
function isSafeKey(key) {
  return isNonEmptyString(key) && !UNSAFE_KEYS.has(key.trim());
}

/**
 * Parses a route parameter into a positive safe integer, or null if invalid.
 */
function parsePositiveIntId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/**
 * Validates and trims an array of non-empty strings, returning null if invalid.
 */
function normalizeStringArray(value) {
  if (!Array.isArray(value) || !value.every(isNonEmptyString)) {
    return null;
  }
  return value.map((item) => item.trim());
}

module.exports = {
  isPlainObject,
  isNonEmptyString,
  isSafeKey,
  parsePositiveIntId,
  normalizeStringArray,
};
