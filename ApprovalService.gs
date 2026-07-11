/**
 * Configurable approval workflows and approval history.
 */
function saveApprovalWorkflow(surveyId, workflow) {
  requirePermission('survey_update');
  dbFindAll('SurveyApproval', function (row) { return row.surveyId === surveyId; })
    .forEach(function (row) { dbDelete('SurveyApproval', row.id); });
  const rows = (workflow || []).map(function (step, index) {
    return {
      surveyId: surveyId,
      approvalType: step.approvalType || 'Direct Approval',
      approvalMethod: step.approvalMethod || 'Email',
      approverType: step.approverType || 'Fixed Approver',
      approverEmail: normalizeEmail(step.approverEmail || ''),
      level: Number(step.level || index + 1),
      messageTemplate: step.messageTemplate || '',
      status: APP_CONFIG.APPROVAL_STATUS.PENDING
    };
  });
  return responseOk(dbBatchInsert('SurveyApproval', rows));
}

function decideApproval(payload) {
  return withUserLock(function () {
    const user = requirePermission('approval_decide');
    assertRequired(payload, ['approvalId', 'decision']);
    const approval = dbFindById('SurveyApproval', payload.approvalId);
    if (!approval) throw new Error('Approval step not found.');
    const decision = payload.decision;
    if ([APP_CONFIG.APPROVAL_STATUS.APPROVED, APP_CONFIG.APPROVAL_STATUS.REJECTED, APP_CONFIG.APPROVAL_STATUS.REVISION].indexOf(decision) < 0) {
      throw new Error('Invalid approval decision.');
    }
    const updated = dbUpdate('SurveyApproval', approval.id, { status: decision });
    dbInsert('ApprovalHistory', {
      surveyId: approval.surveyId,
      approvalId: approval.id,
      approverEmail: user.email,
      decision: decision,
      remarks: sanitizeText(payload.remarks || ''),
      level: approval.level,
      createdAt: nowIso()
    });
    const remaining = dbFindAll('SurveyApproval', function (row) {
      return row.surveyId === approval.surveyId && row.status === APP_CONFIG.APPROVAL_STATUS.PENDING;
    });
    if (decision === APP_CONFIG.APPROVAL_STATUS.REJECTED || decision === APP_CONFIG.APPROVAL_STATUS.REVISION) {
      dbUpdate('Survey', approval.surveyId, { approvalStatus: decision });
    } else if (!remaining.length) {
      dbUpdate('Survey', approval.surveyId, { approvalStatus: APP_CONFIG.APPROVAL_STATUS.APPROVED });
    }
    return responseOk(updated);
  });
}

function getApprovalHistory(surveyId) {
  requirePermission('dashboard_read');
  return responseOk(dbFindAll('ApprovalHistory', function (row) { return row.surveyId === surveyId; }));
}
