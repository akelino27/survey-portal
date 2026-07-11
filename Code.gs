/**
 * Apps Script entrypoint wrappers and admin utilities.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Survey Portal')
    .addItem('Initialize Database', 'setupDatabase')
    .addItem('Open Web App URL', 'showWebAppUrl')
    .addToUi();
}

function showWebAppUrl() {
  SpreadsheetApp.getUi().alert(ScriptApp.getService().getUrl() || 'Deploy this project as a web app first.');
}

function install() {
  return setupDatabase();
}

function saveSettings(payload) {
  requirePermission('settings_manage');
  Object.keys(payload || {}).forEach(function (key) {
    const existing = dbFindOne('Settings', function (row) { return row.key === key; });
    if (existing) {
      dbUpdate('Settings', existing.id, { value: payload[key], updatedBy: currentEmail() });
    } else {
      dbInsert('Settings', { key: key, value: payload[key], type: 'string', updatedBy: currentEmail() });
    }
  });
  return responseOk(true);
}

function listUsers() {
  requirePermission('users_manage');
  return responseOk(dbFindAll('Users'));
}

function saveUser(payload) {
  requirePermission('users_manage');
  assertRequired(payload, ['email', 'role']);
  const existing = dbFindOne('Users', function (row) { return normalizeEmail(row.email) === normalizeEmail(payload.email); });
  const clean = sanitizeObject(payload);
  if (existing) return responseOk(dbUpdate('Users', existing.id, clean));
  return responseOk(dbInsert('Users', Object.assign(clean, { isActive: true })));
}
