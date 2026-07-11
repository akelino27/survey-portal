/**
 * Small repository layer over Google Sheets with UUID keys and batch-friendly records.
 */
function dbHeaders(sheetName) {
  return SHEET_SCHEMAS[sheetName] || [];
}

function dbRows(sheetName) {
  const sheet = getSheet(sheetName);
  const headers = dbHeaders(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values.map(function (row, index) {
    const record = { _row: index + 2 };
    headers.forEach(function (header, col) {
      record[header] = row[col];
    });
    return record;
  });
}

function dbFindAll(sheetName, predicate) {
  const rows = dbRows(sheetName);
  return predicate ? rows.filter(predicate) : rows;
}

function dbFindById(sheetName, id) {
  return dbFindAll(sheetName, function (row) { return row.id === id; })[0] || null;
}

function dbFindOne(sheetName, predicate) {
  return dbFindAll(sheetName, predicate)[0] || null;
}

function dbInsert(sheetName, payload, options) {
  const headers = dbHeaders(sheetName);
  const record = Object.assign({}, payload);
  const ts = nowIso();
  record.id = record.id || uuid();
  if (headers.indexOf('createdAt') >= 0 && !record.createdAt) record.createdAt = ts;
  if (headers.indexOf('updatedAt') >= 0) record.updatedAt = ts;
  const row = headers.map(function (header) { return record[header] == null ? '' : record[header]; });
  getSheet(sheetName).appendRow(row);
  if (!options || !options.skipAudit) {
    auditLog(sheetName, record.id, 'CREATE', record);
  }
  return record;
}

function dbBatchInsert(sheetName, records, options) {
  if (!records.length) return [];
  const headers = dbHeaders(sheetName);
  const ts = nowIso();
  const prepared = records.map(function (payload) {
    const record = Object.assign({}, payload);
    record.id = record.id || uuid();
    if (headers.indexOf('createdAt') >= 0 && !record.createdAt) record.createdAt = ts;
    if (headers.indexOf('updatedAt') >= 0) record.updatedAt = ts;
    return record;
  });
  const values = prepared.map(function (record) {
    return headers.map(function (header) { return record[header] == null ? '' : record[header]; });
  });
  const sheet = getSheet(sheetName);
  sheet.getRange(sheet.getLastRow() + 1, 1, values.length, headers.length).setValues(values);
  if (!options || !options.skipAudit) {
    prepared.forEach(function (record) { auditLog(sheetName, record.id, 'CREATE', record); });
  }
  return prepared;
}

function dbUpdate(sheetName, id, patch, options) {
  const sheet = getSheet(sheetName);
  const headers = dbHeaders(sheetName);
  const existing = dbFindById(sheetName, id);
  if (!existing) throw new Error(sheetName + ' not found: ' + id);
  const updated = Object.assign({}, existing, patch);
  if (headers.indexOf('updatedAt') >= 0) updated.updatedAt = nowIso();
  const values = headers.map(function (header) { return updated[header] == null ? '' : updated[header]; });
  sheet.getRange(existing._row, 1, 1, headers.length).setValues([values]);
  if (!options || !options.skipAudit) {
    auditLog(sheetName, id, 'UPDATE', patch);
  }
  delete updated._row;
  return updated;
}

function dbDelete(sheetName, id) {
  const sheet = getSheet(sheetName);
  const existing = dbFindById(sheetName, id);
  if (!existing) throw new Error(sheetName + ' not found: ' + id);
  sheet.deleteRow(existing._row);
  auditLog(sheetName, id, 'DELETE', {});
  return true;
}

function cacheGet(key) {
  const value = CacheService.getScriptCache().get(key);
  return parseJson(value, null);
}

function cachePut(key, value, seconds) {
  CacheService.getScriptCache().put(key, stringifyJson(value), seconds || APP_CONFIG.CACHE_SECONDS);
}
