/**
 * Workspace identity and role validation.
 */
function getCurrentUser() {
  const email = currentEmail();
  let user = dbFindOne('Users', function (row) {
    return normalizeEmail(row.email) === email;
  });
  if (!user && email) {
    const firstUser = dbFindAll('Users').length === 0;
    user = dbInsert('Users', {
      email: email,
      name: email.split('@')[0],
      role: firstUser ? APP_CONFIG.ROLES.ADMIN : APP_CONFIG.ROLES.EMPLOYEE,
      isActive: true
    });
  }
  if (!user || !toBool(user.isActive)) throw new Error('Your account is not active.');
  return user;
}

function requirePermission(permission) {
  const user = getCurrentUser();
  const allowed = PERMISSIONS[permission] || [];
  if (allowed.indexOf(user.role) < 0) {
    throw new Error('Unauthorized: ' + permission);
  }
  return user;
}

function getSessionInfo() {
  const user = getCurrentUser();
  return responseOk({
    user: user,
    permissions: Object.keys(PERMISSIONS).reduce(function (acc, key) {
      acc[key] = PERMISSIONS[key].indexOf(user.role) >= 0;
      return acc;
    }, {}),
    appName: APP_CONFIG.APP_NAME,
    version: APP_CONFIG.VERSION,
    questionTypes: QUESTION_TYPES
  });
}
