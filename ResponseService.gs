/**
 * Response capture with anti-collision guards and idempotent writes.
 */
function submitResponse(payload) {
  return withDocumentLock(function () {
    return retryWrite(function () {
      const clean = validateResponsePayload(payload);
      const tokenData = validateResponseToken(clean.surveyId, clean.responseToken);
      const survey = dbFindById('Survey', clean.surveyId);
      if (!survey) throw new Error('Survey not found.');
      if (survey.status !== APP_CONFIG.SURVEY_STATUS.ACTIVE) throw new Error('Survey is not accepting responses.');
      const respondentEmail = toBool(survey.requireLogin) ? currentEmail() : normalizeEmail(clean.respondentEmail || tokenData.email || '');
      const requestHash = makeRequestHash(clean.surveyId, respondentEmail, clean.responseToken);
      const existingHash = dbFindOne('SurveyResponses', function (row) { return row.requestHash === requestHash; });
      if (existingHash) return responseOk({ responseId: existingHash.id, duplicate: true });
      if (toBool(survey.oneResponsePerUser) && respondentEmail) {
        const existingUserResponse = dbFindOne('SurveyResponses', function (row) {
          return row.surveyId === clean.surveyId && normalizeEmail(row.respondentEmail) === respondentEmail;
        });
        if (existingUserResponse) throw new Error('You have already submitted a response.');
      }
      const user = respondentEmail ? dbFindOne('Users', function (row) { return normalizeEmail(row.email) === respondentEmail; }) : null;
      const questions = dbFindAll('SurveyQuestion', function (row) { return row.surveyId === clean.surveyId; });
      const questionById = {};
      questions.forEach(function (question) { questionById[question.id] = question; });
      clean.answers.forEach(function (answer) {
        const question = questionById[answer.questionId];
        if (!question) throw new Error('Unknown question: ' + answer.questionId);
        validateAnswer(question, answer);
      });
      const startedAt = clean.startedAt || nowIso();
      const submittedAt = nowIso();
      const response = dbInsert('SurveyResponses', {
        surveyId: clean.surveyId,
        respondentEmail: toBool(survey.anonymousResponse) ? '' : respondentEmail,
        respondentName: toBool(survey.anonymousResponse) ? '' : (clean.respondentName || (user && user.name) || ''),
        departmentId: user && user.departmentId || '',
        division: user && user.division || '',
        team: user && user.team || '',
        location: user && user.location || '',
        managerEmail: user && user.managerEmail || '',
        status: 'Completed',
        startedAt: startedAt,
        submittedAt: submittedAt,
        completionSeconds: Math.max(0, Math.round((new Date(submittedAt) - new Date(startedAt)) / 1000)),
        responseToken: clean.responseToken,
        requestHash: requestHash,
        revision: 1
      });
      const answers = clean.answers.map(function (answer) {
        const question = questionById[answer.questionId];
        return {
          responseId: response.id,
          surveyId: clean.surveyId,
          questionId: answer.questionId,
          categoryId: question.categoryId,
          answerValue: Array.isArray(answer.value) ? stringifyJson(answer.value) : answer.value,
          answerText: answer.text || '',
          score: answer.score || '',
          fileUrl: answer.fileUrl || ''
        };
      });
      dbBatchInsert('SurveyAnswers', answers, { skipAudit: true });
      auditLog('SurveyResponses', response.id, 'SUBMIT', { surveyId: clean.surveyId });
      notifySurveyEvent('Survey Submitted', survey, response);
      return responseOk({ responseId: response.id, duplicate: false });
    });
  });
}

function listResponses(filters) {
  requirePermission('response_read');
  const f = filters || {};
  const rows = dbFindAll('SurveyResponses', function (row) {
    if (f.surveyId && row.surveyId !== f.surveyId) return false;
    if (f.departmentId && row.departmentId !== f.departmentId) return false;
    if (f.status && row.status !== f.status) return false;
    if (f.managerEmail && normalizeEmail(row.managerEmail) !== normalizeEmail(f.managerEmail)) return false;
    if (f.from && row.submittedAt < f.from) return false;
    if (f.to && row.submittedAt > f.to) return false;
    return true;
  });
  return responseOk(rows.sort(function (a, b) { return String(b.submittedAt).localeCompare(String(a.submittedAt)); }));
}

function getResponseDetail(responseId) {
  requirePermission('response_read');
  const response = dbFindById('SurveyResponses', responseId);
  if (!response) throw new Error('Response not found.');
  const answers = dbFindAll('SurveyAnswers', function (row) { return row.responseId === responseId; });
  return responseOk({ response: response, answers: answers });
}
