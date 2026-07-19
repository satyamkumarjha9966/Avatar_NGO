# Avataar Architecture

## Monorepo Structure

```
avataar-ngo/
├── apps/web/          # React + Vite frontend
├── apps/api/          # Express + MongoDB backend
├── packages/          # Shared types, validation, config
└── infrastructure/    # AWS deployment configs
```

## Module Dependency Map

```
shared-config ──┬──> shared-types
                └──> shared-validation
                         │
apps/web ────────────────┼──> API (HTTP/Socket.IO)
apps/api ────────────────┘
         ├──> MongoDB (persistence)
         ├──> Redis (cache, queues, sessions)
         ├──> S3 (media, documents)
         ├──> SES (email)
         ├──> Razorpay (payments)
         └──> WhatsApp API (notifications)
```

## Authentication Design

- Short-lived JWT access tokens (Authorization header)
- HTTP-only refresh token cookies with rotation
- Hashed refresh tokens stored in Session collection
- Reuse detection revokes all sessions
- Optional TOTP 2FA
- Account lockout after failed attempts
- Permission checks on every protected route

## Razorpay Design

1. `POST /donations` creates donation record (status: Created)
2. `POST /payments/razorpay/order` creates Razorpay order
3. Frontend opens Razorpay Checkout
4. `POST /payments/razorpay/verify` validates signature
5. Webhook handler processes events idempotently (PaymentWebhook collection)
6. On capture: update donation, generate receipt, email, update campaign totals atomically

## S3 Design

- Public bucket + CloudFront for CMS/media
- Private bucket for sensitive documents
- Presigned upload URLs with MIME/size validation
- Signed download URLs with short expiry
- MediaAsset and Document collections track metadata

## Notification Design

- BullMQ queues: email, whatsapp, document-generation
- Socket.IO for real-time in-app notifications
- Template system with en/hi variants
- User preferences control channels
- Delivery logs with retry and failure tracking

## MongoDB Relationships (Overview)

- User ↔ Role (many-to-many via role references)
- User → Session (one-to-many)
- MembershipApplication → Member (one-to-one on approval)
- Donation → Payment → DonationReceipt
- CrowdfundingCampaign → Donation (one-to-many)
- Program → Project → Activity/Milestone
- Beneficiary → BeneficiaryAssistance
- Expense → ExpenseApproval workflow
- CmsPage/BlogPost with revision history

## Role & Permission Matrix

See `packages/shared-config/src/constants.ts` for `ROLE_PERMISSIONS`.

Super Admin has all permissions. Auditor is read-only on finance/audit. Member/Volunteer/Donor/Beneficiary have portal-specific permissions assigned at login.
