/**
 * Dashboard KPIs and recent operational activity.
 */
function getDashboardData() {
  requirePermission('dashboard_read');
  const surveys = dbFindAll('Survey');
  const responses = dbFindAll('SurveyResponses');
  const approvals = dbFindAll('SurveyApproval');
  const kpis = {
    activeSurveys: surveys.filter(function (s) { return s.status === APP_CONFIG.SURVEY_STATUS.ACTIVE; }).length,
    draftSurveys: surveys.filter(function (s) { return s.status === APP_CONFIG.SURVEY_STATUS.DRAFT; }).length,
    closedSurveys: surveys.filter(function (s) { return s.status === APP_CONFIG.SURVEY_STATUS.CLOSED; }).length,
    totalResponses: responses.length,
    pendingApprovals: approvals.filter(function (a) { return a.status === APP_CONFIG.APPROVAL_STATUS.PENDING; }).length,
    approvedSurveys: surveys.filter(function (s) { return s.approvalStatus === APP_CONFIG.APPROVAL_STATUS.APPROVED; }).length
  };
  return responseOk({
    kpis: kpis,
    recentSurveys: surveys.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).slice(0, 8),
    recentActivity: getRecentActivity(12),
    charts: buildDashboardCharts(surveys, responses)
  });
}

function buildDashboardCharts(surveys, responses) {
  const byDate = groupCount(responses, function (r) { return String(r.submittedAt || '').slice(0, 10); });
  const byDept = groupCount(responses, function (r) { return r.departmentId || 'Unassigned'; });
  const byStatus = groupCount(surveys, function (s) { return s.status || 'Unknown'; });
  const byCategory = groupCount(surveys, function (s) {
    const tags = String(s.tags || '').split(',')[0];
    return tags || 'General';
  });
  return { responseTrend: byDate, responsesByDepartment: byDept, completionRate: byStatus, responsesByCategory: byCategory };
}

function groupCount(rows, selector) {
  return rows.reduce(function (acc, row) {
    const key = selector(row);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}
