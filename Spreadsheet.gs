/**
 * Spreadsheet initialization and low-level sheet access.
 */
function getSpreadsheet() {
  const id = APP_CONFIG.SPREADSHEET_ID;
  if (id) return SpreadsheetApp.openById(id);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet(name) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  ensureHeader(sheet, SHEET_SCHEMAS[name] || []);
  return sheet;
}

function ensureHeader(sheet, headers) {
  if (!headers.length) return;
  const range = sheet.getRange(1, 1, 1, headers.length);
  const current = range.getValues()[0];
  const needsHeader = headers.some(function (header, index) {
    return current[index] !== header;
  });
  if (needsHeader) {
    range.setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
}

function setupDatabase() {
  Object.keys(SHEET_SCHEMAS).forEach(function (name) {
    getSheet(name);
  });
  seedDefaults();
  return responseOk({ sheets: Object.keys(SHEET_SCHEMAS).length });
}

function seedDefaults() {
  const templates = dbFindAll('Templates');
  if (!templates.length) {
    DEFAULT_TEMPLATES.forEach(function (template) {
      dbInsert('Templates', {
        name: template.name,
        category: template.category,
        description: template.description,
        templateJson: stringifyJson(buildTemplateQuestions(template.name)),
        isActive: true
      }, { skipAudit: true });
    });
  }
  const settings = dbFindAll('Settings');
  if (!settings.length) {
    [
      ['companyName', 'Your Company', 'string'],
      ['defaultTheme', 'Modern', 'string'],
      ['timezone', APP_CONFIG.DEFAULT_TIMEZONE, 'string'],
      ['dateFormat', 'yyyy-MM-dd', 'string'],
      ['retentionPolicyDays', '1095', 'number']
    ].forEach(function (row) {
      dbInsert('Settings', { key: row[0], value: row[1], type: row[2] }, { skipAudit: true });
    });
  }
}

function buildTemplateQuestions(name) {
  return {
    categories: [
      {
        title: name,
        description: 'Core questions',
        questions: [
          { type: 'Rating', title: 'How would you rate your overall experience?', isRequired: true },
          { type: 'Paragraph', title: 'What worked well?', isRequired: false },
          { type: 'Paragraph', title: 'What should we improve?', isRequired: false },
          { type: 'Net Promoter Score', title: 'How likely are you to recommend this?', isRequired: true }
        ]
      }
    ]
  };
}
