

-- Playwright Orchestration Platform Database Initialization
-- This script creates the initial database schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom types
CREATE TYPE user_role_type AS ENUM ('admin', 'qa_architect', 'qa_engineer', 'developer', 'business_analyst', 'viewer');
CREATE TYPE application_type AS ENUM ('web', 'mobile', 'api');
CREATE TYPE environment_type AS ENUM ('dev', 'qa', 'uat', 'staging', 'production');
CREATE TYPE test_type AS ENUM ('happy_path', 'negative_path', 'edge_case');
CREATE TYPE priority_type AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE automation_status_type AS ENUM ('not_automated', 'in_progress', 'automated', 'maintenance_required');
CREATE TYPE execution_status_type AS ENUM ('queued', 'running', 'completed', 'failed', 'cancelled');
CREATE TYPE test_result_status_type AS ENUM ('passed', 'failed', 'skipped', 'timeout');
CREATE TYPE browser_type AS ENUM ('chromium', 'firefox', 'webkit');
CREATE TYPE execution_mode_type AS ENUM ('headed', 'headless');
CREATE TYPE execution_type AS ENUM ('manual_trigger', 'scheduled', 'ci_cd');
CREATE TYPE test_framework_type AS ENUM ('playwright', 'playwright_cucumber');
CREATE TYPE artifact_type AS ENUM ('screenshot', 'video', 'trace', 'log');
CREATE TYPE report_type AS ENUM ('html', 'json', 'pdf', 'junit');
CREATE TYPE secret_type AS ENUM ('database', 'jira', 'application', 'api_key');
CREATE TYPE suite_type AS ENUM ('functional', 'regression', 'smoke', 'integration');

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Roles table
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name user_role_type UNIQUE NOT NULL,
    description TEXT,
    permissions JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Projects table
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    is_active BOOLEAN DEFAULT true,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- User roles junction table
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    assigned_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role_id, project_id)
);

-- Applications table
CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    base_url VARCHAR(500),
    application_type application_type NOT NULL DEFAULT 'web',
    technology_stack JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Environments table
CREATE TABLE environments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    name environment_type NOT NULL,
    url VARCHAR(500),
    database_config_secret VARCHAR(255),
    credentials_secret VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    configuration JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Jira connections table
CREATE TABLE jira_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    base_url VARCHAR(500) NOT NULL,
    credentials_secret VARCHAR(255) NOT NULL,
    project_keys TEXT[] DEFAULT '{}',
    is_xray_enabled BOOLEAN DEFAULT false,
    sync_settings JSONB DEFAULT '{}',
    last_sync_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Jira stories table
CREATE TABLE jira_stories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jira_connection_id UUID NOT NULL REFERENCES jira_connections(id) ON DELETE CASCADE,
    jira_key VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    acceptance_criteria TEXT,
    story_points INTEGER,
    status VARCHAR(100),
    assignee VARCHAR(255),
    labels TEXT[] DEFAULT '{}',
    components TEXT[] DEFAULT '{}',
    raw_data JSONB DEFAULT '{}',
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(jira_connection_id, jira_key)
);

-- Test suites table
CREATE TABLE test_suites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    suite_type suite_type NOT NULL DEFAULT 'functional',
    tags TEXT[] DEFAULT '{}',
    configuration JSONB DEFAULT '{}',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Test cases table
CREATE TABLE test_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_suite_id UUID NOT NULL REFERENCES test_suites(id) ON DELETE CASCADE,
    jira_story_id UUID REFERENCES jira_stories(id) ON DELETE SET NULL,
    name VARCHAR(500) NOT NULL,
    description TEXT,
    test_type test_type NOT NULL DEFAULT 'happy_path',
    priority priority_type NOT NULL DEFAULT 'medium',
    user_story TEXT,
    acceptance_criteria TEXT,
    gherkin_scenario TEXT,
    manual_steps TEXT,
    expected_result TEXT,
    test_data JSONB DEFAULT '{}',
    tags TEXT[] DEFAULT '{}',
    is_automated BOOLEAN DEFAULT false,
    automation_status automation_status_type DEFAULT 'not_automated',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Test steps table
CREATE TABLE test_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    action VARCHAR(255) NOT NULL,
    description TEXT,
    expected_result TEXT,
    step_data JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(test_case_id, step_number)
);

-- Generated tests table
CREATE TABLE generated_tests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    file_path VARCHAR(500) NOT NULL,
    test_framework test_framework_type NOT NULL DEFAULT 'playwright',
    page_objects JSONB DEFAULT '{}',
    test_code TEXT NOT NULL,
    configuration JSONB DEFAULT '{}',
    generation_metadata JSONB DEFAULT '{}',
    generated_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Test executions table
CREATE TABLE test_executions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_suite_id UUID NOT NULL REFERENCES test_suites(id) ON DELETE CASCADE,
    environment_id UUID NOT NULL REFERENCES environments(id) ON DELETE RESTRICT,
    execution_name VARCHAR(255) NOT NULL,
    execution_type execution_type NOT NULL DEFAULT 'manual_trigger',
    browser_type browser_type NOT NULL DEFAULT 'chromium',
    execution_mode execution_mode_type NOT NULL DEFAULT 'headless',
    parallel_workers INTEGER NOT NULL DEFAULT 1,
    tags_filter TEXT[] DEFAULT '{}',
    configuration JSONB DEFAULT '{}',
    status execution_status_type NOT NULL DEFAULT 'queued',
    started_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    total_tests INTEGER DEFAULT 0,
    passed_tests INTEGER DEFAULT 0,
    failed_tests INTEGER DEFAULT 0,
    skipped_tests INTEGER DEFAULT 0,
    execution_duration INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_positive_workers CHECK (parallel_workers > 0),
    CONSTRAINT chk_positive_duration CHECK (execution_duration >= 0)
);

-- Test results table
CREATE TABLE test_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_execution_id UUID NOT NULL REFERENCES test_executions(id) ON DELETE CASCADE,
    test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    status test_result_status_type NOT NULL,
    error_message TEXT,
    stack_trace TEXT,
    execution_duration INTEGER DEFAULT 0,
    retry_count INTEGER DEFAULT 0,
    browser_info JSONB DEFAULT '{}',
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT chk_positive_result_duration CHECK (execution_duration >= 0)
);

-- Execution artifacts table
CREATE TABLE execution_artifacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_result_id UUID NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
    artifact_type artifact_type NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT DEFAULT 0,
    mime_type VARCHAR(100),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Execution reports table
CREATE TABLE execution_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_execution_id UUID NOT NULL REFERENCES test_executions(id) ON DELETE CASCADE,
    report_type report_type NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT DEFAULT 0,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Test metrics table
CREATE TABLE test_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    environment_id UUID NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    total_executions INTEGER DEFAULT 0,
    passed_executions INTEGER DEFAULT 0,
    failed_executions INTEGER DEFAULT 0,
    avg_duration INTEGER DEFAULT 0,
    success_rate DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(test_case_id, environment_id, date),
    CONSTRAINT chk_success_rate_range CHECK (success_rate >= 0 AND success_rate <= 100)
);

-- Secrets references table
CREATE TABLE secrets_references (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    secret_name VARCHAR(255) NOT NULL,
    secret_key VARCHAR(255) NOT NULL,
    secret_type secret_type NOT NULL,
    description TEXT,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, secret_name)
);

-- Audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- System settings table
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(255) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    is_encrypted BOOLEAN DEFAULT false,
    updated_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_active ON users(is_active);

CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_project_id ON user_roles(project_id);

CREATE INDEX idx_applications_project_id ON applications(project_id);
CREATE INDEX idx_environments_application_id ON environments(application_id);
CREATE INDEX idx_environments_active ON environments(is_active);

CREATE INDEX idx_jira_stories_connection_key ON jira_stories(jira_connection_id, jira_key);
CREATE INDEX idx_jira_stories_synced_at ON jira_stories(synced_at);

CREATE INDEX idx_test_suites_project_id ON test_suites(project_id);
CREATE INDEX idx_test_cases_suite_id ON test_cases(test_suite_id);
CREATE INDEX idx_test_cases_jira_story_id ON test_cases(jira_story_id);
CREATE INDEX idx_test_cases_automation_status ON test_cases(automation_status);

CREATE INDEX idx_test_executions_suite_id ON test_executions(test_suite_id);
CREATE INDEX idx_test_executions_environment_id ON test_executions(environment_id);
CREATE INDEX idx_test_executions_status ON test_executions(status);
CREATE INDEX idx_test_executions_started_at ON test_executions(started_at);

CREATE INDEX idx_test_results_execution_id ON test_results(test_execution_id);
CREATE INDEX idx_test_results_test_case_id ON test_results(test_case_id);
CREATE INDEX idx_test_results_status ON test_results(status);

CREATE INDEX idx_execution_artifacts_result_id ON execution_artifacts(test_result_id);
CREATE INDEX idx_execution_artifacts_type ON execution_artifacts(artifact_type);

CREATE INDEX idx_test_metrics_case_env_date ON test_metrics(test_case_id, environment_id, date);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_environments_updated_at BEFORE UPDATE ON environments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_jira_connections_updated_at BEFORE UPDATE ON jira_connections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_jira_stories_updated_at BEFORE UPDATE ON jira_stories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_test_suites_updated_at BEFORE UPDATE ON test_suites FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_test_cases_updated_at BEFORE UPDATE ON test_cases FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_generated_tests_updated_at BEFORE UPDATE ON generated_tests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_secrets_references_updated_at BEFORE UPDATE ON secrets_references FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default roles
INSERT INTO roles (name, description, permissions) VALUES
('admin', 'System Administrator with full access', '["*"]'),
('qa_architect', 'QA Architect with test design and management permissions', '["projects:read", "projects:write", "test_suites:*", "test_cases:*", "executions:*", "reports:*", "jira:*"]'),
('qa_engineer', 'QA Engineer with test execution and reporting permissions', '["projects:read", "test_suites:read", "test_cases:*", "executions:*", "reports:read"]'),
('developer', 'Developer with limited test and execution access', '["projects:read", "test_suites:read", "test_cases:read", "executions:read", "reports:read"]'),
('business_analyst', 'Business Analyst with requirement and reporting access', '["projects:read", "test_suites:read", "test_cases:read", "reports:read", "jira:read"]'),
('viewer', 'Read-only access to reports and test results', '["projects:read", "reports:read", "executions:read"]');

-- Insert default system settings
INSERT INTO system_settings (key, value, description, updated_by) VALUES
('app.name', '"Playwright Orchestration Platform"', 'Application name', (SELECT id FROM users LIMIT 1)),
('app.version', '"1.0.0"', 'Application version', (SELECT id FROM users LIMIT 1)),
('execution.default_timeout', '30000', 'Default test execution timeout in milliseconds', (SELECT id FROM users LIMIT 1)),
('execution.max_parallel_workers', '10', 'Maximum number of parallel test workers', (SELECT id FROM users LIMIT 1)),
('reports.retention_days', '90', 'Number of days to retain test reports', (SELECT id FROM users LIMIT 1)),
('jira.sync_interval_hours', '24', 'Interval in hours for Jira synchronization', (SELECT id FROM users LIMIT 1));


