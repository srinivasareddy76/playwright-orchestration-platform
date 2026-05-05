









import { registerAs } from '@nestjs/config';

export const awsConfig = registerAs('aws', () => ({
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  
  // S3 Configuration
  s3: {
    bucket: process.env.S3_BUCKET || 'playwright-test-reports',
    region: process.env.S3_REGION || process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.S3_ENDPOINT, // For LocalStack
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  },

  // Secrets Manager Configuration
  secretsManager: {
    region: process.env.SECRETS_MANAGER_REGION || process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.SECRETS_MANAGER_ENDPOINT, // For LocalStack
    prefix: process.env.SECRETS_MANAGER_PREFIX || 'playwright/',
  },

  // SQS Configuration
  sqs: {
    region: process.env.SQS_REGION || process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.SQS_ENDPOINT, // For LocalStack
    testExecutionQueue: process.env.SQS_TEST_EXECUTION_QUEUE || 'playwright-test-execution-queue',
    testResultsQueue: process.env.SQS_TEST_RESULTS_QUEUE || 'playwright-test-results-queue',
    notificationsQueue: process.env.SQS_NOTIFICATIONS_QUEUE || 'playwright-notifications-queue',
  },

  // CloudWatch Configuration
  cloudWatch: {
    region: process.env.CLOUDWATCH_REGION || process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.CLOUDWATCH_ENDPOINT, // For LocalStack
    logGroup: process.env.CLOUDWATCH_LOG_GROUP || '/aws/ecs/playwright-backend',
    logStream: process.env.CLOUDWATCH_LOG_STREAM || 'backend-logs',
  },

  // SNS Configuration
  sns: {
    region: process.env.SNS_REGION || process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.SNS_ENDPOINT, // For LocalStack
    testNotificationsTopic: process.env.SNS_TEST_NOTIFICATIONS_TOPIC || 'playwright-test-notifications',
    executionAlertsTopic: process.env.SNS_EXECUTION_ALERTS_TOPIC || 'playwright-execution-alerts',
  },
}));










