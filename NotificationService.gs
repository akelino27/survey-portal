/**
 * Email, Slack, and Google Chat notification dispatch with editable templates.
 */
function notifySurveyEvent(eventType, survey, response) {
  const templates = dbFindAll('NotificationTemplates', function (row) {
    return row.eventType === eventType && toBool(row.isActive);
  });
  if (!templates.length) return;
  templates.forEach(function (template) {
    const subject = renderMessage(template.subject, survey, response);
    const body = renderMessage(template.body, survey, response);
    if (template.channel === 'Email') {
      sendEmailNotification(survey.ownerEmail || currentEmail(), subject, body);
    }
    if (template.channel === 'Slack' || template.channel === 'Google Chat') {
      sendWebhookNotification(template.channel, body);
    }
  });
}

function renderMessage(text, survey, response) {
  const baseUrl = ScriptApp.getService().getUrl();
  const values = {
    SurveyTitle: survey.title || '',
    Requester: survey.ownerEmail || '',
    Department: '',
    SubmissionDate: response && response.submittedAt || nowIso(),
    SurveyURL: baseUrl + '?page=survey&id=' + encodeURIComponent(survey.id),
    ApproveURL: baseUrl + '?page=approvals&surveyId=' + encodeURIComponent(survey.id) + '&decision=approve',
    RejectURL: baseUrl + '?page=approvals&surveyId=' + encodeURIComponent(survey.id) + '&decision=reject'
  };
  return String(text || '').replace(/\{\{(\w+)\}\}/g, function (_, key) {
    return values[key] || '';
  });
}

function sendEmailNotification(to, subject, body) {
  if (!to) return;
  MailApp.sendEmail({ to: to, subject: subject || APP_CONFIG.APP_NAME, htmlBody: body || '' });
}

function sendWebhookNotification(channel, body) {
  const key = channel === 'Slack' ? 'slackWebhook' : 'googleChatWebhook';
  const setting = dbFindOne('Settings', function (row) { return row.key === key; });
  if (!setting || !setting.value) return;
  UrlFetchApp.fetch(setting.value, {
    method: 'post',
    contentType: 'application/json',
    payload: stringifyJson({ text: body })
  });
}
