const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return value;
};

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const stripTags = (str = '') =>
  String(str)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/on\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');

const maskEmail = (email = '') => {
  const parts = String(email).split('@');
  if (parts.length !== 2) return '***';
  const name = parts[0];
  return `${name.slice(0, 2)}***@${parts[1]}`;
};

const sanitizeObjectStrings = (obj) => {
  if (Array.isArray(obj)) return obj.map(sanitizeObjectStrings);
  if (typeof obj === 'string') return stripTags(obj);
  if (obj && typeof obj === 'object' && !(obj instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = sanitizeObjectStrings(v);
    }
    return out;
  }
  return obj;
};

const csvEscape = (value) => {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
};

module.exports = {
  sanitizeValue,
  escapeRegex,
  stripTags,
  maskEmail,
  sanitizeObjectStrings,
  csvEscape,
};
