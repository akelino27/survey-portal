# Enterprise Survey Management System

Google Apps Script and Google Sheets implementation of an internal survey portal with a Google Forms-style builder, approval workflow, response collection, analytics, notifications, audit logs, and anti-collision submission guards.

## Setup

1. Create or open a Google Sheet to use as the database.
2. Add the Apps Script files in this project to a bound or standalone Apps Script project.
3. Set script property `SPREADSHEET_ID` to the target spreadsheet ID if the script is standalone.
4. Run `install()` once to create and seed all normalized sheets.
5. Deploy as a web app for your Workspace domain.

## Architecture

- `Config.gs` defines schema, roles, permissions, survey status, and templates.
- `Database.gs` and `Spreadsheet.gs` provide normalized Google Sheets access with UUID keys.
- `Auth.gs` enforces Workspace login and role-based permissions.
- `SurveyService.gs`, `QuestionService.gs`, `ResponseService.gs`, and `ApprovalService.gs` contain domain workflows.
- `LockService.gs` protects response submissions with document/script/user locks, tokens, retries, idempotency hashes, and optimistic revision checks.
- `DashboardService.gs` and `AnalyticsService.gs` provide KPI and chart datasets.
- `NotificationService.gs` supports email, Slack, and Google Chat template-driven notifications.
- `HTML`, `CSS`, and `JS` folders contain the Bootstrap 5, SweetAlert2, Chart.js, and SortableJS interface.

## Sheets

The system initializes these normalized sheets:

`Settings`, `Users`, `Departments`, `Survey`, `SurveyCategory`, `SurveyQuestion`, `QuestionOption`, `SurveyTheme`, `SurveyApproval`, `SurveyRecipients`, `SurveyResponses`, `SurveyAnswers`, `ApprovalHistory`, `AuditLogs`, `Templates`, `NotificationTemplates`, `Statistics`, and `Indexes`.

## Security And Operations

- All write paths perform server-side validation and role checks.
- Survey submissions use response tokens, request hashes, LockService, retry logic, and duplicate-response checks.
- Internal IDs are stored server-side; expose public survey links through routed web-app URLs.
- Audit logs are written for create, update, delete, submit, approval, and administrative actions.
