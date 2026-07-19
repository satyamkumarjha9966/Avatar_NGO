export type NotificationChannel = 'in_app' | 'email' | 'whatsapp';

export type NotificationDeliveryStatus = 'pending' | 'sent' | 'failed' | 'read';

export type NotificationCategory =
  | 'donation'
  | 'membership'
  | 'volunteer'
  | 'finance'
  | 'system'
  | 'general';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: NotificationCategory;
  type: string;
  status: NotificationDeliveryStatus;
  readAt?: string;
  metadata?: Record<string, unknown>;
  entityType?: string;
  entityId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationTemplate {
  id: string;
  key: string;
  name: string;
  category: NotificationCategory;
  channels: NotificationChannel[];
  subject: string;
  bodyTemplate: string;
  whatsappTemplate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPreference {
  id: string;
  userId: string;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  inAppEnabled: boolean;
  categoryPreferences: Partial<Record<NotificationCategory, boolean>>;
  createdAt: string;
  updatedAt: string;
}

export interface UploadResult {
  url: string;
  key: string;
  bucket: string;
  mimeType: string;
  sizeBytes: number;
  isPublic: boolean;
}
