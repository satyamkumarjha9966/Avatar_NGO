import { SequenceCounterModel } from './sequence-counter.model.js';

export async function getNextSequence(key: string): Promise<number> {
  const counter = await SequenceCounterModel.findOneAndUpdate(
    { key },
    { $inc: { value: 1 } },
    { upsert: true, new: true },
  );
  return counter.value;
}

export async function formatSequentialId(prefix: string, year: number, sequence: number): Promise<string> {
  return `${prefix}-${year}-${String(sequence).padStart(6, '0')}`;
}

export async function generateMemberNumber(memberIdPrefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`member:${year}`);
  return formatSequentialId(memberIdPrefix, year, seq);
}

export async function generateApplicationNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`application:${year}`);
  return formatSequentialId('AVA-APP', year, seq);
}

export async function generateCertificateNumber(certPrefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`certificate:${year}`);
  return formatSequentialId(certPrefix, year, seq);
}

export async function generateDonationNumber(prefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`donation:${year}`);
  return formatSequentialId(prefix, year, seq);
}

export async function generateReceiptNumber(prefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`receipt:${year}`);
  return formatSequentialId(prefix, year, seq);
}

export async function generateVolunteerApplicationNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`volunteer-application:${year}`);
  return formatSequentialId('AVA-VAPP', year, seq);
}

export async function generateVolunteerNumber(prefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`volunteer:${year}`);
  return formatSequentialId(prefix, year, seq);
}

export async function generateExpenseNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`expense:${year}`);
  return formatSequentialId('AVA-EXP', year, seq);
}

export async function generateGrantNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`grant:${year}`);
  return formatSequentialId('AVA-GRT', year, seq);
}
