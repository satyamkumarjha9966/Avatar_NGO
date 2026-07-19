# Avataar NGO Platform

**Transforming Lives, Building Futures**

A production-ready NGO management platform for members, donations, volunteers, beneficiaries, programs, finance, CMS, and more.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, TypeScript, Vite, MUI, TanStack Query, i18next |
| Backend | Node.js, Express, TypeScript, MongoDB, Redis |
| Infrastructure | Docker, AWS (S3, CloudFront, ECS, SES), GitHub Actions |

## Quick Start

### Prerequisites

- Node.js 20+
- npm 10+
- Docker (for MongoDB/Redis)

### Installation

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d mongodb redis
npm run dev
```

| Service | URL |
|---------|-----|
| Web | http://localhost:5173 |
| API | http://localhost:5000 |
| Health | http://localhost:5000/health |
| API Docs | http://localhost:5000/api-docs (Phase 2+) |

### Commands

```bash
npm run dev          # Start web + API
npm run build        # Production build
npm run typecheck    # TypeScript check
npm run test         # Unit tests
npm run test:e2e     # Playwright E2E
npm run seed         # Database seed
npm run docker:up    # Full Docker stack
```

## Project Structure

```
apps/
  web/     # React frontend
  api/     # Express backend
packages/
  shared-config/      # Constants, env schemas
  shared-types/       # TypeScript interfaces
  shared-validation/  # Zod schemas
infrastructure/       # AWS configs
documentation/        # Architecture & deployment
```

## Environment Variables

See:
- `apps/api/.env.example` — Backend configuration
- `apps/web/.env.example` — Frontend configuration

**Never commit real secrets.** Use AWS Secrets Manager in production.

## Default Settings

- Currency: INR
- Timezone: Asia/Kolkata
- Languages: English, Hindi
- Financial year: April 1 – March 31

## Implementation Phases

1. ✅ Foundation (monorepo, Docker, health checks)
2. Authentication & authorization
3. Settings & CMS
4. Membership
5. Donations & Razorpay
6. Crowdfunding
7. Volunteers & events
8. Beneficiaries & programs
9. Finance & grants
10. Meetings
11. Notifications
12. Reports
13. Quality & security
14. AWS deployment

## License

Proprietary — Avataar NGO Platform
