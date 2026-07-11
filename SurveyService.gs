/**
 * Survey lifecycle, categories, templates, and publication.
 */
function createSurvey(payload) {
  return withUserLock(function () {
    const user = requirePermission('survey_create');
    const clean = validateSurveyPayload(payload);
    const survey = dbInsert('Survey', Object.assign(clean, {
      status: APP_CONFIG.SURVEY_STATUS.DRAFT,
      ownerEmail: user.email,
      approvalStatus: APP_CONFIG.APPROVAL_STATUS.PENDING,
      revision: 1
    }));
    createSurveyCategory({ surveyId: survey.id, title: 'General', description: '', sortOrder: 1 });
    return responseOk(survey);
  });
}

function updateSurvey(id, payload) {
  return withUserLock(function () {
    requirePermission('survey_update');
    const existing = dbFindById('Survey', id);
    if (!existing) throw new Error('Survey not found.');
    assertRevision(existing, payload.expectedRevision);
    const clean = validateSurveyPayload(Object.assign({}, existing, payload));
    clean.revision = Number(existing.revision || 0) + 1;
    return responseOk(dbUpdate('Survey', id, clean));
  });
}

function publishSurvey(id) {
  return withDocumentLock(function () {
    requirePermission('survey_publish');
    const survey = dbFindById('Survey', id);
    if (!survey) throw new Error('Survey not found.');
    const questionCount = dbFindAll('SurveyQuestion', function (q) { return q.surveyId === id; }).length;
    if (!questionCount) throw new Error('Cannot publish a survey without questions.');
    const updated = dbUpdate('Survey', id, {
      status: APP_CONFIG.SURVEY_STATUS.ACTIVE,
      publishedAt: nowIso(),
      revision: Number(survey.revision || 0) + 1
    });
    notifySurveyEvent('Survey Approved', updated);
    return responseOk(updated);
  });
}

function closeSurvey(id) {
  return withDocumentLock(function () {
    requirePermission('survey_publish');
    const survey = dbFindById('Survey', id);
    if (!survey) throw new Error('Survey not found.');
    return responseOk(dbUpdate('Survey', id, {
      status: APP_CONFIG.SURVEY_STATUS.CLOSED,
      closedAt: nowIso(),
      revision: Number(survey.revision || 0) + 1
    }));
  });
}

function listSurveys(filters) {
  requirePermission('dashboard_read');
  const f = filters || {};
  const rows = dbFindAll('Survey', function (survey) {
    if (f.status && survey.status !== f.status) return false;
    if (f.ownerEmail && normalizeEmail(survey.ownerEmail) !== normalizeEmail(f.ownerEmail)) return false;
    if (f.search && String(survey.title).toLowerCase().indexOf(String(f.search).toLowerCase()) < 0) return false;
    return true;
  });
  return responseOk(rows.sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); }));
}

function getSurveyBundle(surveyId) {
  const survey = dbFindById('Survey', surveyId);
  if (!survey) throw new Error('Survey not found.');
  const categories = dbFindAll('SurveyCategory', function (row) { return row.surveyId === surveyId; })
    .sort(function (a, b) { return Number(a.sortOrder) - Number(b.sortOrder); });
  const questions = dbFindAll('SurveyQuestion', function (row) { return row.surveyId === surveyId; })
    .sort(function (a, b) { return Number(a.sortOrder) - Number(b.sortOrder); });
  const options = dbFindAll('QuestionOption');
  const categoryMap = {};
  categories.forEach(function (category) {
    category.questions = [];
    categoryMap[category.id] = category;
  });
  questions.forEach(function (question) {
    question.options = options
      .filter(function (option) { return option.questionId === question.id; })
      .sort(function (a, b) { return Number(a.sortOrder) - Number(b.sortOrder); });
    if (categoryMap[question.categoryId]) categoryMap[question.categoryId].questions.push(question);
  });
  return { survey: survey, categories: categories, token: createResponseToken(surveyId) };
}

function getSurveyPublic(surveyId) {
  const bundle = getSurveyBundle(surveyId);
  if (bundle.survey.status !== APP_CONFIG.SURVEY_STATUS.ACTIVE) throw new Error('Survey is not active.');
  return responseOk(bundle);
}

function createSurveyCategory(payload) {
  assertRequired(payload, ['surveyId', 'title']);
  return dbInsert('SurveyCategory', {
    surveyId: payload.surveyId,
    title: sanitizeText(payload.title),
    description: sanitizeText(payload.description || ''),
    sortOrder: Number(payload.sortOrder || 1)
  });
}

function reorderCategories(surveyId, orderedIds) {
  requirePermission('survey_update');
  orderedIds.forEach(function (id, index) {
    dbUpdate('SurveyCategory', id, { sortOrder: index + 1 }, { skipAudit: true });
  });
  auditLog('Survey', surveyId, 'REORDER_CATEGORIES', { orderedIds: orderedIds });
  return responseOk(true);
}

function getTemplates() {
  return responseOk(dbFindAll('Templates', function (row) { return toBool(row.isActive); }));
}
