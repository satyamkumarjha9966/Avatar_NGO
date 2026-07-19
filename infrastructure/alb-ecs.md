# ALB + ECS Fargate Backend

## Architecture

```
Internet → ALB (HTTPS) → Target Group → ECS Fargate (api:5000)
                                              ↓
                                    MongoDB Atlas + ElastiCache Redis
```

## Application Load Balancer

1. Create ALB in public subnets
2. HTTPS listener (ACM certificate for `api.avataar.example.org`)
3. Target group:
   - Protocol: HTTP
   - Port: 5000
   - Health check path: `/health`
   - Healthy threshold: 2
   - Interval: 30s

## ECS Service

- Cluster: `avataar-production`
- Launch type: Fargate
- Task definition: `infrastructure/ecs-task-definition.json`
- Desired count: 2 (minimum for HA)
- Auto-scaling: CPU > 70% → scale out

## Security Groups

**ALB SG:** Inbound 443 from 0.0.0.0/0

**ECS SG:** Inbound 5000 from ALB SG only

## Sticky Sessions

Not required (stateless JWT API). Socket.IO may need ALB stickiness if using multiple tasks — enable target group stickiness for `/socket.io/*` path rule.

## WebSocket / Socket.IO

Add ALB listener rule:
- Path: `/socket.io/*`
- Target: same ECS service
- Enable stickiness (lb cookie, 1 day)

Update CORS and `VITE_SOCKET_URL` to ALB/API domain.
