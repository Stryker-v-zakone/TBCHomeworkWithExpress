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
  normalizeStringArray,
};
