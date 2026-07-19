# Deployment Guide

## Prerequisites

- Node.js 20+
- Docker & Docker Compose
- MongoDB Atlas cluster (production)
- Redis instance (ElastiCache or managed)
- AWS account with IAM permissions
- Razorpay test/live account
- Domain with Route 53 (optional)

## Local Development

```bash
# Clone and install
npm install

# Copy environment files
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# Start MongoDB and Redis
npm run docker:up

# Or start only databases
docker compose up -d mongodb redis

# Run dev servers
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/health

## Seed Data

```bash
SEED_DATABASE=true npm run seed
```

Default super admin (when seeding enabled in Phase 2+):
- Email: `admin@example.org`
- Password: `ReplaceImmediately123!` (must change on first login)

## Testing

```bash
npm run test          # Unit tests
npm run test:e2e      # Playwright (requires dev server)
npm run lint          # ESLint
npm run typecheck     # TypeScript
npm run build         # Production build
```

## Production Docker

```bash
# Build and run production containers locally
docker compose -f docker-compose.prod.yml up --build -d
```

- API: http://localhost:5000
- Web (nginx): http://localhost:8080

## CI/CD

- **CI** (`.github/workflows/ci.yml`): runs on push/PR to `main`/`develop` — typecheck, test, build
- **Deploy** (`.github/workflows/deploy.yml`): runs on version tags — builds Docker images; configure ECR push when ready

## AWS Setup

See detailed guides:
- `infrastructure/cloudfront-s3.md` — frontend S3 + CloudFront
- `infrastructure/alb-ecs.md` — backend ALB + ECS Fargate
- `infrastructure/ecs-task-definition.json` — ECS task template
- `infrastructure/README.md` — architecture overview

### 1. S3 Buckets

Create `avataar-public-media` and `avataar-private-documents` with appropriate policies.

### 2. CloudFront

Origin: public S3 bucket. Enable HTTPS via ACM certificate.

### 3. ECS

- Create ECR repository `avataar-api`
- Build and push Docker image
- Create ECS cluster and Fargate service
- Configure ALB with HTTPS listener

### 4. Secrets Manager

Store all sensitive env vars. Reference in `infrastructure/ecs-task-definition.json`.

### 5. SES

Verify domain and configure `AWS_SES_FROM_EMAIL`.

### 6. MongoDB Atlas

Whitelist ECS NAT gateway IPs. Use connection string in Secrets Manager.

## Razorpay Test Setup

1. Create Razorpay test account
2. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`
3. Configure webhook URL: `https://api.yourdomain.org/api/v1/payments/razorpay/webhook`
4. Set `RAZORPAY_WEBHOOK_SECRET`

## Troubleshooting

| Issue | Solution |
|-------|----------|
| MongoDB connection refused | Ensure `docker compose up -d mongodb` |
| Redis connection error | Ensure Redis is running on port 6379 |
| CORS errors | Add frontend URL to `CORS_ALLOWED_ORIGINS` |
| Env validation fails | Check all required vars in `.env` |
