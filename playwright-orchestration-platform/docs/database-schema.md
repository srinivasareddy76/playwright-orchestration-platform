
# Database Schema Design

## Overview
The Playwright Orchestration Platform uses PostgreSQL as the primary database with the following core entities and relationships.

## Entity Relationship Diagram (Text)

```
Users ──┐
        │
        ├── UserRoles ──── Roles
        │
        ├── Projects ──┐
        │              │
        │              ├── Applications ──── Environments
        │              │
        │              ├── JiraConnections
        │              │
        │              └── TestSuites ──┐
        │                               │
        │                               ├── TestCases ──── TestSteps
        │                               │
        │                               └── TestExecutions ──┐
        │                                                    │
        │                                                    ├── TestResults
        │                                                    │
        │                                                    └── ExecutionArtifacts
        │
        └── AuditLogs
```

## Core Tables

### 1. User Management

#### users
- id (UUID, PK)
- email (VARCHAR, UNIQUE)
- username (VARCHAR, UNIQUE)
- first_name (VARCHAR)
- last_name (VARCHAR)
- password_hash (VARCHAR)
- is_active (BOOLEAN)
- email_verified (BOOLEAN)
- last_login_at (TIMESTAMP)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### roles
- id (UUID, PK)
- name (VARCHAR, UNIQUE) - Admin, QA_Architect, QA_Engineer, Developer, Business_Analyst, Viewer
- description (TEXT)
- permissions (JSONB) - Array of permission strings
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### user_roles
- id (UUID, PK)
- user_id (UUID, FK -> users.id)
- role_id (UUID, FK -> roles.id)
- project_id (UUID, FK -> projects.id, NULLABLE) - For project-specific roles
- assigned_by (UUID, FK -> users.id)
- assigned_at (TIMESTAMP)

### 2. Project Management

#### projects
- id (UUID, PK)
- name (VARCHAR)
- description (TEXT)
- owner_id (UUID, FK -> users.id)
- is_active (BOOLEAN)
- settings (JSONB) - Project-specific configurations
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### applications
- id (UUID, PK)
- project_id (UUID, FK -> projects.id)
- name (VARCHAR)
- description (TEXT)
- base_url (VARCHAR)
- application_type (ENUM: web, mobile, api)
- technology_stack (JSONB)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### environments
- id (UUID, PK)
- application_id (UUID, FK -> applications.id)
- name (VARCHAR) - Dev, QA, UAT, Staging, Production
- url (VARCHAR)
- database_config_secret (VARCHAR) - Reference to AWS Secrets Manager
- credentials_secret (VARCHAR) - Reference to AWS Secrets Manager
- is_active (BOOLEAN)
- configuration (JSONB) - Environment-specific settings
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

### 3. Jira Integration

#### jira_connections
- id (UUID, PK)
- project_id (UUID, FK -> projects.id)
- name (VARCHAR)
- base_url (VARCHAR)
- credentials_secret (VARCHAR) - Reference to AWS Secrets Manager
- project_keys (TEXT[]) - Array of Jira project keys
- is_xray_enabled (BOOLEAN)
- sync_settings (JSONB)
- last_sync_at (TIMESTAMP)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### jira_stories
- id (UUID, PK)
- jira_connection_id (UUID, FK -> jira_connections.id)
- jira_key (VARCHAR) - e.g., PROJ-123
- title (VARCHAR)
- description (TEXT)
- acceptance_criteria (TEXT)
- story_points (INTEGER)
- status (VARCHAR)
- assignee (VARCHAR)
- labels (TEXT[])
- components (TEXT[])
- raw_data (JSONB) - Full Jira issue data
- synced_at (TIMESTAMP)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

### 4. Test Management

#### test_suites
- id (UUID, PK)
- project_id (UUID, FK -> projects.id)
- name (VARCHAR)
- description (TEXT)
- suite_type (ENUM: functional, regression, smoke, integration)
- tags (TEXT[])
- configuration (JSONB) - Browser settings, timeouts, etc.
- created_by (UUID, FK -> users.id)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### test_cases
- id (UUID, PK)
- test_suite_id (UUID, FK -> test_suites.id)
- jira_story_id (UUID, FK -> jira_stories.id, NULLABLE)
- name (VARCHAR)
- description (TEXT)
- test_type (ENUM: happy_path, negative_path, edge_case)
- priority (ENUM: low, medium, high, critical)
- user_story (TEXT)
- acceptance_criteria (TEXT)
- gherkin_scenario (TEXT)
- manual_steps (TEXT)
- expected_result (TEXT)
- test_data (JSONB)
- tags (TEXT[])
- is_automated (BOOLEAN)
- automation_status (ENUM: not_automated, in_progress, automated, maintenance_required)
- created_by (UUID, FK -> users.id)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### test_steps
- id (UUID, PK)
- test_case_id (UUID, FK -> test_cases.id)
- step_number (INTEGER)
- action (VARCHAR)
- description (TEXT)
- expected_result (TEXT)
- step_data (JSONB)
- created_at (TIMESTAMP)

#### generated_tests
- id (UUID, PK)
- test_case_id (UUID, FK -> test_cases.id)
- file_path (VARCHAR)
- test_framework (ENUM: playwright, playwright_cucumber)
- page_objects (JSONB) - Generated page object classes
- test_code (TEXT)
- configuration (JSONB)
- generation_metadata (JSONB)
- generated_by (UUID, FK -> users.id)
- generated_at (TIMESTAMP)
- updated_at (TIMESTAMP)

### 5. Test Execution

#### test_executions
- id (UUID, PK)
- test_suite_id (UUID, FK -> test_suites.id)
- environment_id (UUID, FK -> environments.id)
- execution_name (VARCHAR)
- execution_type (ENUM: manual_trigger, scheduled, ci_cd)
- browser_type (ENUM: chromium, firefox, webkit)
- execution_mode (ENUM: headed, headless)
- parallel_workers (INTEGER)
- tags_filter (TEXT[])
- configuration (JSONB)
- status (ENUM: queued, running, completed, failed, cancelled)
- started_by (UUID, FK -> users.id)
- started_at (TIMESTAMP)
- completed_at (TIMESTAMP)
- total_tests (INTEGER)
- passed_tests (INTEGER)
- failed_tests (INTEGER)
- skipped_tests (INTEGER)
- execution_duration (INTEGER) - in milliseconds
- created_at (TIMESTAMP)

#### test_results
- id (UUID, PK)
- test_execution_id (UUID, FK -> test_executions.id)
- test_case_id (UUID, FK -> test_cases.id)
- status (ENUM: passed, failed, skipped, timeout)
- error_message (TEXT)
- stack_trace (TEXT)
- execution_duration (INTEGER) - in milliseconds
- retry_count (INTEGER)
- browser_info (JSONB)
- started_at (TIMESTAMP)
- completed_at (TIMESTAMP)

#### execution_artifacts
- id (UUID, PK)
- test_result_id (UUID, FK -> test_results.id)
- artifact_type (ENUM: screenshot, video, trace, log)
- file_path (VARCHAR) - S3 path
- file_size (BIGINT)
- mime_type (VARCHAR)
- metadata (JSONB)
- created_at (TIMESTAMP)

### 6. Reporting & Analytics

#### execution_reports
- id (UUID, PK)
- test_execution_id (UUID, FK -> test_executions.id)
- report_type (ENUM: html, json, pdf, junit)
- file_path (VARCHAR) - S3 path
- file_size (BIGINT)
- generated_at (TIMESTAMP)

#### test_metrics
- id (UUID, PK)
- test_case_id (UUID, FK -> test_cases.id)
- environment_id (UUID, FK -> environments.id)
- date (DATE)
- total_executions (INTEGER)
- passed_executions (INTEGER)
- failed_executions (INTEGER)
- avg_duration (INTEGER)
- success_rate (DECIMAL)
- created_at (TIMESTAMP)

### 7. System Management

#### secrets_references
- id (UUID, PK)
- project_id (UUID, FK -> projects.id)
- secret_name (VARCHAR)
- secret_key (VARCHAR) - AWS Secrets Manager key
- secret_type (ENUM: database, jira, application, api_key)
- description (TEXT)
- created_by (UUID, FK -> users.id)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### audit_logs
- id (UUID, PK)
- user_id (UUID, FK -> users.id, NULLABLE)
- action (VARCHAR)
- resource_type (VARCHAR)
- resource_id (UUID)
- old_values (JSONB)
- new_values (JSONB)
- ip_address (INET)
- user_agent (TEXT)
- created_at (TIMESTAMP)

#### system_settings
- id (UUID, PK)
- key (VARCHAR, UNIQUE)
- value (JSONB)
- description (TEXT)
- is_encrypted (BOOLEAN)
- updated_by (UUID, FK -> users.id)
- updated_at (TIMESTAMP)

## Indexes

### Performance Indexes
```sql
-- User lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Project relationships
CREATE INDEX idx_applications_project_id ON applications(project_id);
CREATE INDEX idx_environments_application_id ON environments(application_id);

-- Test execution queries
CREATE INDEX idx_test_executions_suite_env ON test_executions(test_suite_id, environment_id);
CREATE INDEX idx_test_executions_status ON test_executions(status);
CREATE INDEX idx_test_executions_started_at ON test_executions(started_at);

-- Test results queries
CREATE INDEX idx_test_results_execution_id ON test_results(test_execution_id);
CREATE INDEX idx_test_results_status ON test_results(status);

-- Jira integration
CREATE INDEX idx_jira_stories_connection_key ON jira_stories(jira_connection_id, jira_key);

-- Audit logs
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
```

### Composite Indexes
```sql
-- Test case lookups
CREATE INDEX idx_test_cases_suite_type ON test_cases(test_suite_id, test_type);

-- Execution artifacts
CREATE INDEX idx_execution_artifacts_result_type ON execution_artifacts(test_result_id, artifact_type);

-- Metrics queries
CREATE INDEX idx_test_metrics_case_env_date ON test_metrics(test_case_id, environment_id, date);
```

## Constraints

### Foreign Key Constraints
All foreign key relationships are enforced with CASCADE DELETE where appropriate and RESTRICT where data integrity is critical.

### Check Constraints
```sql
-- Ensure valid email format
ALTER TABLE users ADD CONSTRAINT chk_users_email_format 
CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- Ensure positive values
ALTER TABLE test_executions ADD CONSTRAINT chk_positive_workers 
CHECK (parallel_workers > 0);

ALTER TABLE test_results ADD CONSTRAINT chk_positive_duration 
CHECK (execution_duration >= 0);

-- Ensure valid percentages
ALTER TABLE test_metrics ADD CONSTRAINT chk_success_rate_range 
CHECK (success_rate >= 0 AND success_rate <= 100);
```

## Views

### Execution Summary View
```sql
CREATE VIEW v_execution_summary AS
SELECT 
    te.id,
    te.execution_name,
    p.name as project_name,
    ts.name as test_suite_name,
    e.name as environment_name,
    te.status,
    te.total_tests,
    te.passed_tests,
    te.failed_tests,
    te.skipped_tests,
    ROUND((te.passed_tests::decimal / NULLIF(te.total_tests, 0)) * 100, 2) as success_rate,
    te.execution_duration,
    te.started_at,
    te.completed_at,
    u.username as started_by_username
FROM test_executions te
JOIN test_suites ts ON te.test_suite_id = ts.id
JOIN projects p ON ts.project_id = p.id
JOIN environments e ON te.environment_id = e.id
JOIN users u ON te.started_by = u.id;
```

### Test Case Status View
```sql
CREATE VIEW v_test_case_status AS
SELECT 
    tc.id,
    tc.name,
    tc.test_type,
    tc.priority,
    tc.automation_status,
    ts.name as test_suite_name,
    p.name as project_name,
    js.jira_key,
    COUNT(tr.id) as total_executions,
    COUNT(CASE WHEN tr.status = 'passed' THEN 1 END) as passed_executions,
    COUNT(CASE WHEN tr.status = 'failed' THEN 1 END) as failed_executions,
    tc.created_at,
    tc.updated_at
FROM test_cases tc
JOIN test_suites ts ON tc.test_suite_id = ts.id
JOIN projects p ON ts.project_id = p.id
LEFT JOIN jira_stories js ON tc.jira_story_id = js.id
LEFT JOIN test_results tr ON tc.id = tr.test_case_id
GROUP BY tc.id, tc.name, tc.test_type, tc.priority, tc.automation_status, 
         ts.name, p.name, js.jira_key, tc.created_at, tc.updated_at;
```

