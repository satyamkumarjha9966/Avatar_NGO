import { Queue, Worker, type Job } from 'bullmq';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

export interface EmailJobData {
  to: string;
  subject: string;
  body: string;
  metadata?: Record<string, unknown>;
}

export interface WhatsAppJobData {
  to: string;
  message: string;
  metadata?: Record<string, unknown>;
}

function isAwsSesConfigured(): boolean {
  const key = env.AWS_ACCESS_KEY_ID?.trim();
  const secret = env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!key || !secret) return false;
  const placeholders = ['replace_me', 'your_access_key', 'changeme'];
  return !placeholders.some((p) => key.toLowerCase().includes(p) || secret.toLowerCase().includes(p));
}

function isWhatsAppConfigured(): boolean {
  return Boolean(
    env.WHATSAPP_ENABLED &&
    env.WHATSAPP_ACCESS_TOKEN &&
    env.WHATSAPP_PHONE_NUMBER_ID &&
    env.WHATSAPP_ACCESS_TOKEN !== 'replace_me',
  );
}

function getQueueConnection() {
  return {
    url: env.REDIS_URL,
    maxRetriesPerRequest: null,
  };
}

let emailQueue: Queue | null = null;
let whatsappQueue: Queue | null = null;
let emailWorker: Worker | null = null;
let whatsappWorker: Worker | null = null;

async function sendEmail(data: EmailJobData): Promise<void> {
  if (!isAwsSesConfigured()) {
    logger.info({ to: data.to, subject: data.subject, mode: 'mock' }, 'Mock email send');
    return;
  }

  const ses = new SESClient({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
    },
  });

  await ses.send(new SendEmailCommand({
    Source: env.AWS_SES_FROM_EMAIL,
    Destination: { ToAddresses: [data.to] },
    ReplyToAddresses: [env.AWS_SES_REPLY_TO_EMAIL],
    Message: {
      Subject: { Data: data.subject, Charset: 'UTF-8' },
      Body: { Html: { Data: data.body, Charset: 'UTF-8' } },
    },
  }));

  logger.info({ to: data.to, subject: data.subject }, 'Email sent via SES');
}

async function sendWhatsApp(data: WhatsAppJobData): Promise<void> {
  if (!isWhatsAppConfigured()) {
    logger.info({ to: data.to, mode: 'mock' }, 'Mock WhatsApp send');
    return;
  }

  const version = env.WHATSAPP_API_VERSION ?? 'v21.0';
  const url = `${env.WHATSAPP_API_BASE_URL}/${version}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: data.to.replace(/\D/g, ''),
      type: 'text',
      text: { body: data.message },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`WhatsApp API error: ${response.status} ${text}`);
  }

  logger.info({ to: data.to }, 'WhatsApp message sent');
}

async function processEmailJob(job: Job<EmailJobData>): Promise<void> {
  await sendEmail(job.data);
}

async function processWhatsAppJob(job: Job<WhatsAppJobData>): Promise<void> {
  await sendWhatsApp(job.data);
}

export function initNotificationQueues(): void {
  if (env.NODE_ENV === 'test') return;

  const queueOptions = {
    connection: getQueueConnection(),
    prefix: env.QUEUE_PREFIX,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential' as const, delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  };

  emailQueue = new Queue('email', queueOptions);

  whatsappQueue = new Queue('whatsapp', queueOptions);

  emailWorker = new Worker('email', processEmailJob, {
    connection: getQueueConnection(),
    prefix: env.QUEUE_PREFIX,
    concurrency: env.QUEUE_EMAIL_CONCURRENCY,
  });

  whatsappWorker = new Worker('whatsapp', processWhatsAppJob, {
    connection: getQueueConnection(),
    prefix: env.QUEUE_PREFIX,
    concurrency: env.QUEUE_WHATSAPP_CONCURRENCY,
  });

  emailWorker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id }, 'Email job failed');
  });

  whatsappWorker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id }, 'WhatsApp job failed');
  });

  logger.info('Notification queues initialized');
}

export async function enqueueEmail(data: EmailJobData): Promise<void> {
  if (env.NODE_ENV === 'test' || !emailQueue) {
    await sendEmail(data);
    return;
  }
  await emailQueue.add('send', data);
}

export async function enqueueWhatsApp(data: WhatsAppJobData): Promise<void> {
  if (env.NODE_ENV === 'test' || !whatsappQueue) {
    await sendWhatsApp(data);
    return;
  }
  await whatsappQueue.add('send', data);
}

export async function closeNotificationQueues(): Promise<void> {
  await Promise.all([
    emailWorker?.close(),
    whatsappWorker?.close(),
    emailQueue?.close(),
    whatsappQueue?.close(),
  ]);
  emailWorker = null;
  whatsappWorker = null;
  emailQueue = null;
  whatsappQueue = null;
}
