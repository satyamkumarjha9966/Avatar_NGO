import { resolve, dirname, extname } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../config/logger.js';
import type { UploadResult } from '@avataar/shared-types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LOCAL_UPLOAD_ROOT = resolve(__dirname, '../../../storage/uploads');

function isAwsConfigured(): boolean {
  const key = env.AWS_ACCESS_KEY_ID?.trim();
  const secret = env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!key || !secret) return false;
  const placeholders = ['replace_me', 'your_access_key', 'changeme'];
  return !placeholders.some((p) => key.toLowerCase().includes(p) || secret.toLowerCase().includes(p));
}

function getS3Client(): S3Client | null {
  if (!isAwsConfigured()) return null;
  return new S3Client({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
    },
  });
}

function buildPublicUrl(bucket: string, key: string): string {
  if (env.AWS_CLOUDFRONT_DOMAIN) {
    return `https://${env.AWS_CLOUDFRONT_DOMAIN}/${key}`;
  }
  return `https://${bucket}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

async function saveLocalFile(
  buffer: Buffer,
  key: string,
  isPublic: boolean,
): Promise<UploadResult> {
  const folder = isPublic ? 'public' : 'private';
  const filePath = resolve(LOCAL_UPLOAD_ROOT, folder, key);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, buffer);

  const url = isPublic
    ? `${env.API_URL}/storage/uploads/${folder}/${key}`
    : `${env.API_URL}/api/v1/uploads/private/${key}`;

  logger.info({ key, isPublic, mode: 'local' }, 'File saved to local storage');

  return {
    url,
    key,
    bucket: 'local',
    mimeType: '',
    sizeBytes: buffer.length,
    isPublic,
  };
}

export async function uploadFile(
  file: Express.Multer.File,
  isPublic: boolean,
): Promise<UploadResult> {
  const ext = extname(file.originalname) || '';
  const key = `${isPublic ? 'public' : 'private'}/${Date.now()}-${randomUUID()}${sanitizeFilename(ext)}`;
  const bucket = isPublic ? env.AWS_S3_PUBLIC_BUCKET : env.AWS_S3_PRIVATE_BUCKET;
  const s3 = getS3Client();

  if (!s3) {
    const result = await saveLocalFile(file.buffer, key.replace(/^(public|private)\//, ''), isPublic);
    return { ...result, mimeType: file.mimetype, sizeBytes: file.size };
  }

  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    ...(isPublic ? { ACL: 'public-read' } : {}),
  }));

  const url = isPublic
    ? buildPublicUrl(bucket, key)
    : await getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: bucket, Key: key }),
        { expiresIn: env.SIGNED_URL_EXPIRY_SECONDS },
      );

  logger.info({ key, bucket, isPublic, mode: 's3' }, 'File uploaded to S3');

  return {
    url,
    key,
    bucket,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    isPublic,
  };
}

export function validateUploadMimeType(mimeType: string, allowed: string[]): void {
  if (!allowed.includes(mimeType)) {
    throw new AppError(400, 'File type is not allowed.', 'INVALID_FILE_TYPE');
  }
}

export function getAllowedImageTypes(): string[] {
  return env.ALLOWED_IMAGE_TYPES.split(',').map((t) => t.trim());
}

export function getAllowedDocumentTypes(): string[] {
  return env.ALLOWED_DOCUMENT_TYPES.split(',').map((t) => t.trim());
}

export { isAwsConfigured, LOCAL_UPLOAD_ROOT };
