export interface AuditLogEntry {
  id: string;
  actorId?: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  beforeSummary?: string;
  afterSummary?: string;
  reason?: string;
  createdAt: string;
}
