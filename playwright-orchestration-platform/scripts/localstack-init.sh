
#!/bin/bash

# LocalStack initialization script for Playwright Orchestration Platform
# This script sets up AWS services for local development

echo "Initializing LocalStack services for Playwright Orchestration Platform..."

# Wait for LocalStack to be ready
sleep 10

# Set AWS CLI configuration for LocalStack
export AWS_ACCESS_KEY_ID=localstack
export AWS_SECRET_ACCESS_KEY=localstack
export AWS_DEFAULT_REGION=us-east-1

# Create S3 bucket for test reports and artifacts
echo "Creating S3 bucket for test reports..."
awslocal s3 mb s3://playwright-test-reports
awslocal s3 mb s3://playwright-test-artifacts

# Set bucket policies for public read access to reports
cat > /tmp/bucket-policy.json << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::playwright-test-reports/*"
        }
    ]
}
EOF

awslocal s3api put-bucket-policy --bucket playwright-test-reports --policy file:///tmp/bucket-policy.json

# Create Secrets Manager secrets for development
echo "Creating Secrets Manager secrets..."

# Database credentials
awslocal secretsmanager create-secret \
    --name "playwright/dev/database" \
    --description "Development database credentials" \
    --secret-string '{
        "host": "postgres",
        "port": 5432,
        "database": "playwright_orchestration",
        "username": "postgres",
        "password": "postgres"
    }'

# Jira credentials (example)
awslocal secretsmanager create-secret \
    --name "playwright/dev/jira" \
    --description "Development Jira credentials" \
    --secret-string '{
        "baseUrl": "https://your-company.atlassian.net",
        "username": "jira-user@company.com",
        "apiToken": "your-jira-api-token",
        "projectKeys": ["PROJ", "TEST"]
    }'

# Application secrets
awslocal secretsmanager create-secret \
    --name "playwright/dev/app" \
    --description "Development application secrets" \
    --secret-string '{
        "jwtSecret": "dev-jwt-secret-change-in-production",
        "encryptionKey": "dev-encryption-key-32-chars-long",
        "sessionSecret": "dev-session-secret"
    }'

# Test application credentials
awslocal secretsmanager create-secret \
    --name "playwright/dev/test-app" \
    --description "Test application credentials" \
    --secret-string '{
        "adminUser": "admin@test.com",
        "adminPassword": "admin123",
        "testUser": "test@test.com",
        "testPassword": "test123"
    }'

# Create SQS queues for test execution
echo "Creating SQS queues..."
awslocal sqs create-queue --queue-name playwright-test-execution-queue
awslocal sqs create-queue --queue-name playwright-test-results-queue
awslocal sqs create-queue --queue-name playwright-notifications-queue

# Create CloudWatch log groups
echo "Creating CloudWatch log groups..."
awslocal logs create-log-group --log-group-name /aws/ecs/playwright-backend
awslocal logs create-log-group --log-group-name /aws/ecs/playwright-frontend
awslocal logs create-log-group --log-group-name /aws/ecs/playwright-test-engine

# Create SNS topics for notifications
echo "Creating SNS topics..."
awslocal sns create-topic --name playwright-test-notifications
awslocal sns create-topic --name playwright-execution-alerts

echo "LocalStack initialization completed successfully!"

# List created resources
echo "Created resources:"
echo "S3 Buckets:"
awslocal s3 ls

echo "Secrets:"
awslocal secretsmanager list-secrets --query 'SecretList[].Name' --output table

echo "SQS Queues:"
awslocal sqs list-queues

echo "SNS Topics:"
awslocal sns list-topics

