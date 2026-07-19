import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { env } from '../../config/env.js';
import { GeneratedDocumentModel } from '../membership/generated-document.model.js';
import { generateVerificationCode } from '../membership/membership.mappers.js';
import type { IMember } from '../membership/member.model.js';
import type { IMembershipPlan } from '../membership/membership-plan.model.js';
import type { GeneratedDocumentType } from '@avataar/shared-types';

const DOCUMENTS_DIR = join(process.cwd(), 'storage', 'documents');

async function ensureDocumentsDir(): Promise<void> {
  await mkdir(DOCUMENTS_DIR, { recursive: true });
}

async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { margin: 1, width: 120 });
}

interface DocumentContext {
  member: IMember;
  planName: string;
  orgName: string;
  verifyUrl: string;
}

async function buildIdCardPdf(ctx: DocumentContext): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [340, 220], margin: 20 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    void (async () => {
      doc.fontSize(14).font('Helvetica-Bold').text(ctx.orgName, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica').text('MEMBER ID CARD', { align: 'center' });
      doc.moveDown();
      doc.fontSize(11).text(`Name: ${ctx.member.personalInfo.fullName}`);
      doc.text(`Member ID: ${ctx.member.memberNumber}`);
      doc.text(`Plan: ${ctx.planName}`);
      doc.text(`Joined: ${ctx.member.joinedAt.toLocaleDateString('en-IN')}`);
      if (ctx.member.expiresAt) {
        doc.text(`Expires: ${ctx.member.expiresAt.toLocaleDateString('en-IN')}`);
      } else {
        doc.text('Validity: Lifetime');
      }
      doc.moveDown();
      const qr = await generateQrDataUrl(ctx.verifyUrl);
      doc.image(qr, doc.page.width / 2 - 40, doc.y, { width: 80 });
      doc.fontSize(7).text('Scan to verify', doc.page.width / 2 - 40, doc.y + 85, { width: 80, align: 'center' });
      doc.end();
    })();
  });
}

async function buildCertificatePdf(ctx: DocumentContext): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    void (async () => {
      doc.fontSize(22).font('Helvetica-Bold').text(ctx.orgName, { align: 'center' });
      doc.moveDown();
      doc.fontSize(16).text('Certificate of Membership', { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(12).font('Helvetica').text('This is to certify that', { align: 'center' });
      doc.moveDown();
      doc.fontSize(18).font('Helvetica-Bold').text(ctx.member.personalInfo.fullName, { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).font('Helvetica').text(
        `is a valued member of ${ctx.orgName} under the ${ctx.planName} membership category.`,
        { align: 'center' },
      );
      doc.moveDown();
      doc.text(`Membership Number: ${ctx.member.memberNumber}`, { align: 'center' });
      doc.text(`Certificate Number: ${ctx.member.certificateNumber}`, { align: 'center' });
      doc.text(`Issue Date: ${ctx.member.joinedAt.toLocaleDateString('en-IN')}`, { align: 'center' });
      if (ctx.member.expiresAt) {
        doc.text(`Valid Until: ${ctx.member.expiresAt.toLocaleDateString('en-IN')}`, { align: 'center' });
      }
      doc.moveDown(2);
      const qr = await generateQrDataUrl(ctx.verifyUrl);
      doc.image(qr, doc.page.width / 2 - 50, doc.y, { width: 100 });
      doc.fontSize(8).text('Verify at: ' + ctx.verifyUrl, 50, doc.page.height - 80, { align: 'center', width: doc.page.width - 100 });
      doc.end();
    })();
  });
}

export async function generateMemberDocuments(
  member: IMember,
  plan: IMembershipPlan,
  orgName: string,
): Promise<{ idCardPath: string; certificatePath: string }> {
  await ensureDocumentsDir();

  const verifyMemberUrl = `${env.DOCUMENT_VERIFY_BASE_URL}/member/${member.verificationCode}`;
  const verifyCertUrl = `${env.DOCUMENT_VERIFY_BASE_URL}/certificate/${member.certificateNumber}`;

  const ctx: DocumentContext = {
    member,
    planName: plan.name.en,
    orgName,
    verifyUrl: verifyMemberUrl,
  };

  const idCardBuffer = await buildIdCardPdf(ctx);
  const certBuffer = await buildCertificatePdf({ ...ctx, verifyUrl: verifyCertUrl });

  const idCardFile = `id-card-${member.memberNumber}.pdf`;
  const certFile = `certificate-${member.certificateNumber}.pdf`;
  const idCardPath = join(DOCUMENTS_DIR, idCardFile);
  const certPath = join(DOCUMENTS_DIR, certFile);

  await writeFile(idCardPath, idCardBuffer);
  await writeFile(certPath, certBuffer);

  await GeneratedDocumentModel.updateMany(
    { memberId: member._id, documentType: 'member_id_card', status: 'active' },
    { status: 'revoked', revokedAt: new Date() },
  );
  await GeneratedDocumentModel.updateMany(
    { memberId: member._id, documentType: 'membership_certificate', status: 'active' },
    { status: 'revoked', revokedAt: new Date() },
  );

  await GeneratedDocumentModel.create([
    {
      documentType: 'member_id_card' as GeneratedDocumentType,
      memberId: member._id,
      documentNumber: member.memberNumber,
      verificationCode: member.verificationCode,
      filePath: idCardPath,
      status: 'active',
      metadata: { layout: 'wallet' },
    },
    {
      documentType: 'membership_certificate' as GeneratedDocumentType,
      memberId: member._id,
      documentNumber: member.certificateNumber,
      verificationCode: member.certificateNumber,
      filePath: certPath,
      status: 'active',
      metadata: { layout: 'a4' },
    },
  ]);

  return { idCardPath, certificatePath: certPath };
}

export async function getActiveDocumentPath(
  memberId: string,
  documentType: GeneratedDocumentType,
): Promise<string | null> {
  const doc = await GeneratedDocumentModel.findOne({
    memberId,
    documentType,
    status: 'active',
  }).sort({ generatedAt: -1 });
  return doc?.filePath ?? null;
}

export function createVerificationCode(): string {
  return generateVerificationCode();
}
