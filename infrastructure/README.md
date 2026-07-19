# AWS Deployment Architecture

## Overview

Avataar uses a split deployment model:

- **Frontend**: React build → S3 → CloudFront → Route 53 (ACM TLS)
- **Backend**: ALB → ECS Fargate → Node.js API → MongoDB Atlas, Redis, S3, SES

## Environments

| Environment | Purpose |
|-------------|---------|
| development | Local Docker Compose |
| staging | Pre-production validation |
| production | Live NGO platform |

## Frontend (S3 + CloudFront)

1. Build `apps/web` with production env vars
2. Upload `dist/` to S3 bucket (versioned)
3. CloudFront distribution with OAI/OAC
4. Invalidate `/*` on deploy
5. Route 53 alias to CloudFront

## Backend (ECS Fargate)

1. Build `apps/api` Docker image
2. Push to ECR
3. ECS task definition with:
   - Container port 5000
   - Health check: `GET /health`
   - Readiness: `GET /ready`
4. ALB target group health checks
5. Auto-scaling on CPU/memory

## Secrets

Use AWS Secrets Manager (`avataar/production/api`) for:

- JWT secrets
- MongoDB URI
- Razorpay keys
- WhatsApp tokens
- Encryption key

ECS task role should read secrets; avoid static keys in production.

## IAM Task Role Permissions

- `s3:GetObject`, `s3:PutObject` on public/private buckets
- `ses:SendEmail`, `ses:SendRawEmail`
- `secretsmanager:GetSecretValue`
- `logs:CreateLogStream`, `logs:PutLogEvents`

## S3 Buckets

- **Public**: website media, CMS images (CloudFront origin)
- **Private**: receipts, ID documents, beneficiary files (signed URLs only)

## Monitoring

- CloudWatch Logs for ECS tasks
- ALB access logs
- Custom metrics: donation volume, API latency, queue depth

## Rollback

1. ECS: revert to previous task definition revision
2. Frontend: restore previous S3 version + CloudFront invalidation
3. Database: migrations are forward-only; use feature flags for risky changes

See `documentation/DEPLOYMENT.md` for step-by-step setup.
