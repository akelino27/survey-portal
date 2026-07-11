/**
 * Locking, retries, response tokens, and optimistic concurrency helpers.
 */
function withDocumentLock(callback) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) throw new Error('System is busy. Please try again.');
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function withScriptLock(callback) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('System is busy. Please try again.');
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function withUserLock(callback) {
  const lock = LockService.getUserLock();
  if (!lock.tryLock(10000)) throw new Error('Another action is already running for your account.');
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function retryWrite(callback) {
  let lastError;
  for (let attempt = 1; attempt <= APP_CONFIG.MAX_WRITE_RETRIES; attempt++) {
    try {
      return callback(attempt);
    } catch (err) {
      lastError = err;
      Utilities.sleep(200 * attempt);
    }
  }
  throw lastError;
}

function createResponseToken(surveyId) {
  const token = uuid();
  const key = 'response-token:' + surveyId + ':' + token;
  cachePut(key, { surveyId: surveyId, token: token, createdAt: nowIso(), email: currentEmail() }, APP_CONFIG.RESPONSE_TOKEN_TTL_SECONDS);
  return token;
}

function validateResponseToken(surveyId, token) {
  const key = 'response-token:' + surveyId + ':' + token;
  const data = cacheGet(key);
  if (!data || data.surveyId !== surveyId) throw new Error('Invalid or expired response token.');
  return data;
}

function assertRevision(entity, expectedRevision) {
  if (expectedRevision == null || expectedRevision === '') return;
  if (String(entity.revision || '0') !== String(expectedRevision)) {
    throw new Error('This record was updated by someone else. Refresh and try again.');
  }
}
