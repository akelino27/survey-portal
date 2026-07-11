/**
 * Question CRUD, options, duplication, and ordering.
 */
function createQuestion(payload) {
  return withUserLock(function () {
    requirePermission('survey_update');
    const clean = validateQuestionPayload(payload);
    const question = dbInsert('SurveyQuestion', {
      surveyId: clean.surveyId,
      categoryId: clean.categoryId,
      type: clean.type,
      title: clean.title,
      helpText: clean.helpText || '',
      placeholder: clean.placeholder || '',
      isRequired: toBool(clean.isRequired),
      validationJson: stringifyJson(clean.validation || {}),
      logicJson: stringifyJson(clean.logic || {}),
      defaultValue: clean.defaultValue || '',
      randomizeOptions: toBool(clean.randomizeOptions),
      sortOrder: Number(clean.sortOrder || 1)
    });
    saveQuestionOptions(question.id, clean.options || []);
    return responseOk(dbFindById('SurveyQuestion', question.id));
  });
}

function updateQuestion(id, payload) {
  return withUserLock(function () {
    requirePermission('survey_update');
    const existing = dbFindById('SurveyQuestion', id);
    if (!existing) throw new Error('Question not found.');
    const clean = sanitizeObject(payload);
    const updated = dbUpdate('SurveyQuestion', id, {
      type: clean.type || existing.type,
      title: clean.title || existing.title,
      helpText: clean.helpText || '',
      placeholder: clean.placeholder || '',
      isRequired: toBool(clean.isRequired),
      validationJson: stringifyJson(clean.validation || parseJson(existing.validationJson, {})),
      logicJson: stringifyJson(clean.logic || parseJson(existing.logicJson, {})),
      defaultValue: clean.defaultValue || '',
      randomizeOptions: toBool(clean.randomizeOptions),
      sortOrder: Number(clean.sortOrder || existing.sortOrder)
    });
    if (clean.options) saveQuestionOptions(id, clean.options);
    return responseOk(updated);
  });
}

function saveQuestionOptions(questionId, options) {
  dbFindAll('QuestionOption', function (row) { return row.questionId === questionId; })
    .forEach(function (row) { dbDelete('QuestionOption', row.id); });
  dbBatchInsert('QuestionOption', options.map(function (option, index) {
    return {
      questionId: questionId,
      label: sanitizeText(option.label || option.value || ''),
      value: sanitizeText(option.value || option.label || ''),
      imageUrl: sanitizeText(option.imageUrl || ''),
      score: option.score || '',
      sortOrder: index + 1
    };
  }), { skipAudit: true });
}

function duplicateQuestion(id) {
  return withUserLock(function () {
    requirePermission('survey_update');
    const source = dbFindById('SurveyQuestion', id);
    if (!source) throw new Error('Question not found.');
    const options = dbFindAll('QuestionOption', function (row) { return row.questionId === id; });
    const copy = dbInsert('SurveyQuestion', Object.assign({}, source, {
      id: uuid(),
      title: source.title + ' (Copy)',
      sortOrder: Number(source.sortOrder || 0) + 1
    }));
    dbBatchInsert('QuestionOption', options.map(function (option) {
      return Object.assign({}, option, { id: uuid(), questionId: copy.id });
    }), { skipAudit: true });
    return responseOk(copy);
  });
}

function deleteQuestion(id) {
  return withUserLock(function () {
    requirePermission('survey_update');
    dbFindAll('QuestionOption', function (row) { return row.questionId === id; })
      .forEach(function (row) { dbDelete('QuestionOption', row.id); });
    dbDelete('SurveyQuestion', id);
    return responseOk(true);
  });
}

function moveQuestion(id, categoryId, sortOrder) {
  requirePermission('survey_update');
  return responseOk(dbUpdate('SurveyQuestion', id, {
    categoryId: categoryId,
    sortOrder: Number(sortOrder || 1)
  }));
}

function replaceSurveyStructure(payload) {
  return withUserLock(function () {
    requirePermission('survey_update');
    assertRequired(payload, ['surveyId', 'categories']);
    const surveyId = payload.surveyId;
    const categories = sanitizeObject(payload.categories || []);
    if (!Array.isArray(categories) || !categories.length) throw new Error('At least one category is required.');
    dbFindAll('QuestionOption', function (option) {
      const question = dbFindById('SurveyQuestion', option.questionId);
      return question && question.surveyId === surveyId;
    }).forEach(function (option) { dbDelete('QuestionOption', option.id); });
    dbFindAll('SurveyQuestion', function (question) { return question.surveyId === surveyId; })
      .forEach(function (question) { dbDelete('SurveyQuestion', question.id); });
    dbFindAll('SurveyCategory', function (category) { return category.surveyId === surveyId; })
      .forEach(function (category) { dbDelete('SurveyCategory', category.id); });
    categories.forEach(function (categoryPayload, categoryIndex) {
      const category = dbInsert('SurveyCategory', {
        surveyId: surveyId,
        title: categoryPayload.title || 'Untitled Category',
        description: categoryPayload.description || '',
        sortOrder: categoryIndex + 1
      });
      (categoryPayload.questions || []).forEach(function (questionPayload, questionIndex) {
        const question = dbInsert('SurveyQuestion', {
          surveyId: surveyId,
          categoryId: category.id,
          type: questionPayload.type,
          title: questionPayload.title,
          helpText: questionPayload.helpText || '',
          placeholder: questionPayload.placeholder || '',
          isRequired: toBool(questionPayload.isRequired),
          validationJson: stringifyJson(questionPayload.validation || {}),
          logicJson: stringifyJson(questionPayload.logic || {}),
          defaultValue: questionPayload.defaultValue || '',
          randomizeOptions: toBool(questionPayload.randomizeOptions),
          sortOrder: questionIndex + 1
        });
        saveQuestionOptions(question.id, questionPayload.options || []);
      });
    });
    auditLog('Survey', surveyId, 'REPLACE_STRUCTURE', { categories: categories.length });
    return responseOk(getSurveyBundle(surveyId));
  });
}
