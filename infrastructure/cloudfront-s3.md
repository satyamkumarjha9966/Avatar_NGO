# CloudFront + S3 Frontend Deployment

## S3 Bucket (Static Website)

1. Create bucket `avataar-web-prod` in `ap-south-1`
2. Enable versioning
3. Block all public access (use CloudFront OAC)
4. Upload `apps/web/dist/` contents after `npm run build -w @avataar/web`

## CloudFront Distribution

| Setting | Value |
|---------|-------|
| Origin | S3 bucket with OAC |
| Default root object | `index.html` |
| Viewer protocol | Redirect HTTP to HTTPS |
| Compress objects | Yes |
| Price class | Use only North America and Europe (or all edge locations) |

### SPA Routing

Create custom error response:
- HTTP 403 → `/index.html` with 200 response
- HTTP 404 → `/index.html` with 200 response

### Cache Behaviors

- `index.html` — min TTL 0, max TTL 300
- `assets/*` — max TTL 31536000 (immutable hashed files)

## Deploy Script

```bash
npm run build -w @avataar/web
aws s3 sync apps/web/dist/ s3://avataar-web-prod/ --delete
aws cloudfront create-invalidation --distribution-id DIST_ID --paths "/*"
```

## Environment Variables (build time)

Set in CI or locally before build:

```
VITE_API_BASE_URL=https://api.avataar.example.org/api/v1
VITE_SOCKET_URL=https://api.avataar.example.org
VITE_PUBLIC_SITE_URL=https://www.avataar.example.org
```
