/**
 * Shared utility helpers used by all services.
 */
function nowIso() {
  return new Date().toISOString();
}

function uuid() {
  return Utilities.getUuid();
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function currentEmail() {
  return normalizeEmail(Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail());
}

function toBool(value) {
  if (typeof value === 'boolean') return value;
  return ['true', 'yes', '1', 'y'].indexOf(String(value).toLowerCase()) >= 0;
}

function parseJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (err) {
    return fallback;
  }
}

function stringifyJson(value) {
  return JSON.stringify(value || {});
}

function sanitizeText(value) {
  return String(value == null ? '' : value)
    .replace(/[<>&"']/g, function (char) {
      return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[char];
    })
    .trim();
}

function sanitizeObject(input) {
  if (Array.isArray(input)) return input.map(sanitizeObject);
  if (input && typeof input === 'object') {
    return Object.keys(input).reduce(function (acc, key) {
      acc[key] = sanitizeObject(input[key]);
      return acc;
    }, {});
  }
  return typeof input === 'string' ? sanitizeText(input) : input;
}

function assertRequired(payload, fields) {
  const missing = fields.filter(function (field) {
    return payload[field] === undefined || payload[field] === null || String(payload[field]).trim() === '';
  });
  if (missing.length) throw new Error('Missing required fields: ' + missing.join(', '));
}

function responseOk(data) {
  return { ok: true, data: data || null, timestamp: nowIso() };
}

function responseError(err) {
  const message = err && err.message ? err.message : String(err);
  return { ok: false, error: message, timestamp: nowIso() };
}

function makeRequestHash(surveyId, email, token) {
  const raw = [surveyId, normalizeEmail(email), token].join('|');
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw);
  return digest.map(function (byte) {
    const hex = (byte < 0 ? byte + 256 : byte).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function templateEval(filename, data) {
  const template = HtmlService.createTemplateFromFile(filename);
  template.app = data || {};
  return template.evaluate()
    .setTitle(APP_CONFIG.APP_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
