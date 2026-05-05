# Playwright Test Orchestration Platform

An enterprise-grade web application for automated testing orchestration using Playwright, designed for QA engineers, developers, and business users.

## 🏗️ Architecture

This platform provides a complete solution for:
- Test case generation from user stories and Gherkin scenarios
- Jira/Xray integration for requirement traceability
- Secure test execution with Playwright
- Comprehensive reporting and analytics
- CI/CD pipeline integration

## 📁 Project Structure

```
playwright-orchestration-platform/
├── frontend/                    # Next.js React application
├── backend/                     # NestJS API server
├── test-engine/                # Playwright test generation & execution
├── infrastructure/             # Terraform AWS infrastructure
├── docker/                     # Docker configurations
├── ci-cd/                      # Pipeline configurations
├── docs/                       # Documentation
├── scripts/                    # Utility scripts
└── examples/                   # Sample configurations
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- AWS CLI configured
- Terraform 1.5+

### Local Development
```bash
# Clone and setup
git clone <repository-url>
cd playwright-orchestration-platform

# Install dependencies
npm run install:all

# Start development environment
docker-compose up -d

# Run the application
npm run dev
```

### Production Deployment
```bash
# Deploy infrastructure
cd infrastructure
terraform init
terraform plan
terraform apply

# Deploy application
npm run deploy:prod
```

## 🔧 Configuration

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `AWS_REGION`: AWS region for services
- `JIRA_BASE_URL`: Jira instance URL
- `SECRETS_MANAGER_PREFIX`: AWS Secrets Manager prefix

### Secrets Management
All sensitive data is stored in AWS Secrets Manager:
- Database credentials
- Jira API tokens
- Application secrets
- Third-party integrations

## 📖 Documentation

- [Architecture Overview](./docs/architecture.md)
- [API Documentation](./docs/api.md)
- [Deployment Guide](./docs/deployment.md)
- [User Guide](./docs/user-guide.md)
- [Developer Guide](./docs/developer-guide.md)

## 🔒 Security

- JWT-based authentication
- Role-based access control
- AWS Secrets Manager integration
- Encrypted data at rest and in transit
- Audit logging for all operations

## 🤝 Contributing

Please read our [Contributing Guide](./docs/contributing.md) for development setup and guidelines.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
