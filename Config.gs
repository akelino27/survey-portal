/**
 * Central configuration, sheet schema, constants, and role policy.
 */
const APP_CONFIG = Object.freeze({
  APP_NAME: 'Enterprise Survey Management System',
  VERSION: '1.0.0',
  SPREADSHEET_ID: PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || '',
  DEFAULT_TIMEZONE: 'Asia/Manila',
  CACHE_SECONDS: 300,
  RESPONSE_TOKEN_TTL_SECONDS: 21600,
  MAX_WRITE_RETRIES: 3,
  PUBLIC_ROUTES: ['survey', 'submitResponse', 'getSurveyPublic'],
  ROLES: {
    ADMIN: 'Administrator',
    HR: 'HR',
    MANAGER: 'Manager',
    APPROVER: 'Approver',
    EMPLOYEE: 'Employee',
    VIEWER: 'Viewer'
  },
  SURVEY_STATUS: {
    DRAFT: 'Draft',
    ACTIVE: 'Active',
    CLOSED: 'Closed',
    ARCHIVED: 'Archived'
  },
  APPROVAL_STATUS: {
    PENDING: 'Pending',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    REVISION: 'Returned for Revision'
  }
});

const PERMISSIONS = Object.freeze({
  dashboard_read: ['Administrator', 'HR', 'Manager', 'Approver', 'Viewer'],
  survey_create: ['Administrator', 'HR', 'Manager'],
  survey_update: ['Administrator', 'HR'],
  survey_publish: ['Administrator', 'HR'],
  survey_delete: ['Administrator'],
  approval_decide: ['Administrator', 'HR', 'Manager', 'Approver'],
  response_read: ['Administrator', 'HR', 'Manager', 'Viewer'],
  analytics_read: ['Administrator', 'HR', 'Manager', 'Viewer'],
  settings_manage: ['Administrator'],
  users_manage: ['Administrator', 'HR']
});

const SHEET_SCHEMAS = Object.freeze({
  Settings: ['id', 'key', 'value', 'type', 'updatedAt', 'updatedBy'],
  Users: ['id', 'email', 'name', 'departmentId', 'division', 'team', 'location', 'managerEmail', 'role', 'isActive', 'createdAt', 'updatedAt'],
  Departments: ['id', 'name', 'headEmail', 'parentDepartmentId', 'isActive', 'createdAt', 'updatedAt'],
  Survey: ['id', 'title', 'description', 'bannerImage', 'logo', 'colorPalette', 'themeId', 'startDate', 'endDate', 'allowExtension', 'extendedUntil', 'status', 'anonymousResponse', 'requireLogin', 'oneResponsePerUser', 'allowEditAfterSubmission', 'shuffleQuestions', 'shuffleOptions', 'estimatedCompletionTime', 'tags', 'ownerEmail', 'approvalStatus', 'revision', 'createdAt', 'updatedAt', 'publishedAt', 'closedAt'],
  SurveyCategory: ['id', 'surveyId', 'title', 'description', 'sortOrder', 'createdAt', 'updatedAt'],
  SurveyQuestion: ['id', 'surveyId', 'categoryId', 'type', 'title', 'helpText', 'placeholder', 'isRequired', 'validationJson', 'logicJson', 'defaultValue', 'randomizeOptions', 'sortOrder', 'createdAt', 'updatedAt'],
  QuestionOption: ['id', 'questionId', 'label', 'value', 'imageUrl', 'score', 'sortOrder', 'createdAt', 'updatedAt'],
  SurveyTheme: ['id', 'surveyId', 'logo', 'banner', 'background', 'primaryColor', 'secondaryColor', 'accentColor', 'fontFamily', 'headerStyle', 'buttonStyle', 'successPage', 'thankYouMessage', 'completionAnimation', 'createdAt', 'updatedAt'],
  SurveyApproval: ['id', 'surveyId', 'approvalType', 'approvalMethod', 'approverType', 'approverEmail', 'level', 'messageTemplate', 'status', 'createdAt', 'updatedAt'],
  SurveyRecipients: ['id', 'surveyId', 'recipientType', 'recipientValue', 'scheduledAt', 'reminderJson', 'sentAt', 'createdAt', 'updatedAt'],
  SurveyResponses: ['id', 'surveyId', 'respondentEmail', 'respondentName', 'departmentId', 'division', 'team', 'location', 'managerEmail', 'status', 'startedAt', 'submittedAt', 'completionSeconds', 'responseToken', 'requestHash', 'revision', 'createdAt', 'updatedAt'],
  SurveyAnswers: ['id', 'responseId', 'surveyId', 'questionId', 'categoryId', 'answerValue', 'answerText', 'score', 'fileUrl', 'createdAt', 'updatedAt'],
  ApprovalHistory: ['id', 'surveyId', 'approvalId', 'approverEmail', 'decision', 'remarks', 'level', 'createdAt'],
  AuditLogs: ['id', 'entityType', 'entityId', 'action', 'actorEmail', 'metadataJson', 'createdAt'],
  Templates: ['id', 'name', 'category', 'description', 'templateJson', 'isActive', 'createdAt', 'updatedAt'],
  NotificationTemplates: ['id', 'eventType', 'channel', 'subject', 'body', 'isActive', 'updatedAt', 'updatedBy'],
  Statistics: ['id', 'surveyId', 'metric', 'dimension', 'value', 'calculatedAt'],
  Indexes: ['id', 'entityType', 'entityId', 'indexKey', 'indexValue', 'createdAt']
});

const QUESTION_TYPES = Object.freeze([
  'Short Answer', 'Paragraph', 'Multiple Choice', 'Checkbox', 'Dropdown',
  'Linear Scale', 'Rating', 'Likert Scale', 'Radio Button Horizontal',
  'Radio Button Vertical', '1 -> 5', '5 -> 1', '1 -> 10', 'Emoji Rating',
  'Star Rating', 'Date', 'Time', 'Yes / No', 'File Upload', 'Email',
  'Number', 'Currency', 'Percentage', 'Ranking', 'Grid',
  'Multiple Choice Grid', 'Checkbox Grid', 'Image Choice', 'Matrix',
  'Net Promoter Score'
]);

const DEFAULT_TEMPLATES = Object.freeze([
  { name: 'Employee Satisfaction', category: 'HR', description: 'Engagement, manager support, culture, and retention signals.' },
  { name: 'Exit Interview', category: 'HR', description: 'Structured exit feedback and improvement opportunities.' },
  { name: 'Training Evaluation', category: 'Learning', description: 'Session quality, trainer effectiveness, and follow-up needs.' },
  { name: 'IT Request Feedback', category: 'IT', description: 'Resolution quality, speed, and support experience.' },
  { name: 'Customer Satisfaction', category: 'Operations', description: 'Internal customer satisfaction and NPS.' },
  { name: 'Performance Review', category: 'People', description: 'Role expectations, strengths, goals, and development plan.' }
]);
