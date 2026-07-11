/**
 * Analytics aggregation and export-friendly datasets.
 */
function getAnalyticsData(filters) {
  requirePermission('analytics_read');
  const responses = listResponses(filters || {}).data || [];
  const answers = dbFindAll('SurveyAnswers', function (answer) {
    return !filters || !filters.surveyId || answer.surveyId === filters.surveyId;
  });
  const total = responses.length;
  const completed = responses.filter(function (row) { return row.status === 'Completed'; }).length;
  const avgCompletion = total ? Math.round(responses.reduce(function (sum, row) {
    return sum + Number(row.completionSeconds || 0);
  }, 0) / total) : 0;
  return responseOk({
    totals: {
      totalResponses: total,
      completed: completed,
      pending: responses.filter(function (row) { return row.status === 'Pending'; }).length,
      averageCompletionTime: avgCompletion,
      responseRate: total ? Math.round((completed / total) * 100) : 0
    },
    dimensions: {
      department: groupCount(responses, function (row) { return row.departmentId || 'Unassigned'; }),
      division: groupCount(responses, function (row) { return row.division || 'Unassigned'; }),
      location: groupCount(responses, function (row) { return row.location || 'Unassigned'; }),
      manager: groupCount(responses, function (row) { return row.managerEmail || 'Unassigned'; }),
      trend: groupCount(responses, function (row) { return String(row.submittedAt || '').slice(0, 10); })
    },
    answers: summarizeAnswers(answers)
  });
}

function summarizeAnswers(answers) {
  return answers.reduce(function (acc, answer) {
    const key = answer.questionId;
    if (!acc[key]) acc[key] = { count: 0, values: {} };
    acc[key].count += 1;
    const value = String(answer.answerText || answer.answerValue || 'Blank');
    acc[key].values[value] = (acc[key].values[value] || 0) + 1;
    return acc;
  }, {});
}

function exportResponsesCsv(surveyId) {
  requirePermission('response_read');
  const responses = dbFindAll('SurveyResponses', function (row) { return !surveyId || row.surveyId === surveyId; });
  const headers = dbHeaders('SurveyResponses');
  const csv = [headers.join(',')].concat(responses.map(function (row) {
    return headers.map(function (header) {
      return '"' + String(row[header] || '').replace(/"/g, '""') + '"';
    }).join(',');
  })).join('\n');
  return responseOk(csv);
}
