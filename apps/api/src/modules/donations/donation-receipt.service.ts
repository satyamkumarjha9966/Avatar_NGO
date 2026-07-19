import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { env } from '../../config/env.js';
import { DonationReceiptModel } from './donation-receipt.model.js';
import type { IDonation } from './donation.model.js';
import type { IOrganizationSettings } from '../settings/organization-settings.model.js';
import { amountInWords, getFinancialYear } from './donation.mappers.js';

const RECEIPTS_DIR = join(process.cwd(), 'storage', 'receipts');

async function ensureReceiptsDir(): Promise<void> {
  await mkdir(RECEIPTS_DIR, { recursive: true });
}

interface ReceiptContext {
  donation: IDonation;
  settings: IOrganizationSettings;
  receiptNumber: string;
  verifyUrl: string;
}

async function buildReceiptPdf(ctx: ReceiptContext): Promise<Buffer> {
  const { donation, settings, receiptNumber, verifyUrl } = ctx;
  const amount = donation.amountPaise / 100;
  const eligible = (donation.eligibleAmountPaise ?? donation.amountPaise) / 100;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    void (async () => {
      doc.fontSize(18).font('Helvetica-Bold').text(settings.name.en, { align: 'center' });
      doc.fontSize(10).font('Helvetica').text(settings.address.en, { align: 'center' });
      if (settings.pan) doc.text(`PAN: ${settings.pan}`, { align: 'center' });
      if (settings.registrationNumber) doc.text(`Reg. No: ${settings.registrationNumber}`, { align: 'center' });
      doc.moveDown();
      doc.fontSize(14).font('Helvetica-Bold').text('DONATION RECEIPT', { align: 'center', underline: true });
      doc.moveDown();

      doc.fontSize(10).font('Helvetica');
      doc.text(`Receipt No: ${receiptNumber}`);
      doc.text(`Receipt Date: ${new Date().toLocaleDateString('en-IN')}`);
      doc.text(`Financial Year: ${donation.financialYear ?? getFinancialYear()}`);
      doc.moveDown();

      doc.text(`Donor Name: ${donation.isAnonymous ? 'Anonymous' : donation.donorDetails.name}`);
      if (donation.donorDetails.address) {
        doc.text(`Address: ${donation.donorDetails.address}, ${donation.donorDetails.city ?? ''} ${donation.donorDetails.state ?? ''} ${donation.donorDetails.postalCode ?? ''}`);
      }
      doc.text(`Email: ${donation.donorDetails.email}`);
      doc.text(`Mobile: ${donation.donorDetails.mobile}`);
      doc.moveDown();

      doc.text(`Amount: ₹${amount.toLocaleString('en-IN')}`);
      doc.text(`Amount in words: ${amountInWords(donation.amountPaise)}`);
      doc.text(`Purpose: ${donation.purpose}`);
      doc.text(`Payment Method: ${donation.paymentMethod.replace(/_/g, ' ')}`);
      if (donation.offlineReference) doc.text(`Reference: ${donation.offlineReference}`);
      doc.moveDown();

      if (settings.eightyGNumber && donation.taxReceiptRequested) {
        doc.font('Helvetica-Bold').text('80G Tax Exemption Details', { underline: true });
        doc.font('Helvetica');
        doc.text(`80G Registration No: ${settings.eightyGNumber}`);
        doc.text(`Eligible Amount: ₹${eligible.toLocaleString('en-IN')}`);
        doc.moveDown();
        doc.fontSize(8).text(
          'Disclaimer: This receipt is issued for donation purposes. The NGO must validate tax and legal wording with its accountant or legal adviser.',
          { align: 'justify' },
        );
      }

      doc.moveDown();
      const qr = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 100 });
      doc.image(qr, doc.page.width / 2 - 50, doc.y, { width: 100 });
      doc.fontSize(8).text(`Verify at: ${verifyUrl}`, 50, doc.page.height - 60, { align: 'center', width: doc.page.width - 100 });
      doc.end();
    })();
  });
}

export async function generateDonationReceipt(
  donation: IDonation,
  settings: IOrganizationSettings,
  receiptNumber: string,
): Promise<string> {
  await ensureReceiptsDir();

  const verifyUrl = `${env.DOCUMENT_VERIFY_BASE_URL}/donation/${receiptNumber}`;
  const buffer = await buildReceiptPdf({ donation, settings, receiptNumber, verifyUrl });
  const filePath = join(RECEIPTS_DIR, `receipt-${receiptNumber}.pdf`);
  await writeFile(filePath, buffer);

  const snapshot = {
    receiptNumber,
    donationNumber: donation.donationNumber,
    donorName: donation.isAnonymous ? 'Anonymous' : donation.donorDetails.name,
    amountPaise: donation.amountPaise,
    purpose: donation.purpose,
    paymentMethod: donation.paymentMethod,
    financialYear: donation.financialYear ?? getFinancialYear(),
    orgName: settings.name.en,
    orgPan: settings.pan,
    eightyGNumber: settings.eightyGNumber,
    eligibleAmountPaise: donation.eligibleAmountPaise ?? donation.amountPaise,
    issuedAt: new Date().toISOString(),
  };

  await DonationReceiptModel.create({
    receiptNumber,
    donationId: donation._id,
    financialYear: donation.financialYear ?? getFinancialYear(),
    snapshot,
    filePath,
    status: 'active',
  });

  return filePath;
}

export async function getReceiptFilePath(receiptNumber: string): Promise<string | null> {
  const receipt = await DonationReceiptModel.findOne({ receiptNumber, status: 'active' });
  return receipt?.filePath ?? null;
}
