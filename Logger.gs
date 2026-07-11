/**
 * Audit logging facade. Avoid logging secrets or full response payloads.
 */
function auditLog(entityType, entityId, action, metadata) {
  try {
    dbInsert('AuditLogs', {
      entityType: entityType,
      entityId: entityId,
      action: action,
      actorEmail: currentEmail(),
      metadataJson: stringifyJson(metadata || {}),
      createdAt: nowIso()
    }, { skipAudit: true });
  } catch (err) {
    console.error('Audit log failed', err);
  }
}

function getRecentActivity(limit) {
  return dbFindAll('AuditLogs')
    .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); })
    .slice(0, limit || 10);
}
