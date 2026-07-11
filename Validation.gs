/**
 * Server-side validation for survey and response payloads.
 */
function validateSurveyPayload(payload) {
  assertRequired(payload, ['title']);
  const status = payload.status || APP_CONFIG.SURVEY_STATUS.DRAFT;
  if (Object.keys(APP_CONFIG.SURVEY_STATUS).map(function (key) { return APP_CONFIG.SURVEY_STATUS[key]; }).indexOf(status) < 0) {
    throw new Error('Invalid survey status.');
  }
  return sanitizeObject(payload);
}

function validateQuestionPayload(payload) {
  assertRequired(payload, ['surveyId', 'categoryId', 'type', 'title']);
  if (QUESTION_TYPES.indexOf(payload.type) < 0) throw new Error('Unsupported question type: ' + payload.type);
  return sanitizeObject(payload);
}

function validateResponsePayload(payload) {
  assertRequired(payload, ['surveyId', 'responseToken', 'answers']);
  if (!Array.isArray(payload.answers)) throw new Error('Answers must be an array.');
  return sanitizeObject(payload);
}

function validateAnswer(question, answer) {
  if (toBool(question.isRequired) && (answer.value === undefined || answer.value === null || String(answer.value).trim() === '')) {
    throw new Error('Required question missing: ' + question.title);
  }
  const rules = parseJson(question.validationJson, {});
  const text = String(answer.value || '');
  if (rules.characterLimit && text.length > Number(rules.characterLimit)) throw new Error('Character limit exceeded: ' + question.title);
  if (rules.regex && text && !(new RegExp(rules.regex).test(text))) throw new Error('Invalid format: ' + question.title);
  if (rules.minimum !== undefined && Number(text) < Number(rules.minimum)) throw new Error('Minimum value not met: ' + question.title);
  if (rules.maximum !== undefined && Number(text) > Number(rules.maximum)) throw new Error('Maximum value exceeded: ' + question.title);
}
