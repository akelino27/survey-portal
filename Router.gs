/**
 * HTTP routing and RPC facade for google.script.run.
 */
function doGet(e) {
  setupDatabase();
  const page = (e && e.parameter && e.parameter.page) || 'dashboard';
  const id = e && e.parameter && e.parameter.id || '';
  const route = {
    dashboard: 'HTML/dashboard',
    builder: 'HTML/survey-builder',
    survey: 'HTML/survey',
    responses: 'HTML/responses',
    analytics: 'HTML/analytics',
    settings: 'HTML/settings',
    users: 'HTML/users'
  }[page] || 'HTML/dashboard';
  return templateEval(route, { page: page, id: id, baseUrl: ScriptApp.getService().getUrl() });
}

function doPost(e) {
  try {
    const body = parseJson(e.postData && e.postData.contents, {});
    const action = body.action;
    const payload = body.payload || {};
    const result = rpc(action, payload);
    return ContentService.createTextOutput(stringifyJson(result)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(stringifyJson(responseError(err))).setMimeType(ContentService.MimeType.JSON);
  }
}

function rpc(action, payload) {
  const routes = {
    getSessionInfo: getSessionInfo,
    setupDatabase: setupDatabase,
    getDashboardData: getDashboardData,
    listSurveys: listSurveys,
    createSurvey: createSurvey,
    updateSurvey: function (p) { return updateSurvey(p.id, p); },
    publishSurvey: function (p) { return publishSurvey(p.id); },
    closeSurvey: function (p) { return closeSurvey(p.id); },
    getSurveyBundle: function (p) { return responseOk(getSurveyBundle(p.surveyId)); },
    getSurveyPublic: function (p) { return getSurveyPublic(p.surveyId); },
    createQuestion: createQuestion,
    replaceSurveyStructure: replaceSurveyStructure,
    updateQuestion: function (p) { return updateQuestion(p.id, p); },
    duplicateQuestion: function (p) { return duplicateQuestion(p.id); },
    deleteQuestion: function (p) { return deleteQuestion(p.id); },
    moveQuestion: function (p) { return moveQuestion(p.id, p.categoryId, p.sortOrder); },
    submitResponse: submitResponse,
    listResponses: listResponses,
    getResponseDetail: function (p) { return getResponseDetail(p.responseId); },
    getAnalyticsData: getAnalyticsData,
    exportResponsesCsv: function (p) { return exportResponsesCsv(p.surveyId); },
    saveApprovalWorkflow: function (p) { return saveApprovalWorkflow(p.surveyId, p.workflow); },
    decideApproval: decideApproval,
    getApprovalHistory: function (p) { return getApprovalHistory(p.surveyId); },
    getTemplates: getTemplates,
    saveSettings: saveSettings,
    listUsers: listUsers,
    saveUser: saveUser
  };
  if (!routes[action]) throw new Error('Unknown action: ' + action);
  return routes[action](payload || {});
}
