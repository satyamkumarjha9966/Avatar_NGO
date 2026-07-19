import type { IDonation } from './donation.model.js';
import type { IDonorProfile } from './donor-profile.model.js';
import type { Donation, DonorProfile } from '@avataar/shared-types';

export function maskPan(pan?: string): string | undefined {
  if (!pan || pan.length < 4) return undefined;
  return `${pan.slice(0, 2)}****${pan.slice(-2)}`;
}

export function toDonationDto(donation: IDonation, includePan = false): Donation {
  return {
    id: donation._id.toString(),
    donationNumber: donation.donationNumber,
    receiptNumber: donation.receiptNumber,
    userId: donation.userId?.toString(),
    status: donation.status,
    paymentMethod: donation.paymentMethod,
    amountPaise: donation.amountPaise,
    currency: donation.currency,
    purpose: donation.purpose,
    donorDetails: {
      name: donation.isAnonymous ? 'Anonymous Donor' : donation.donorDetails.name,
      email: donation.donorDetails.email,
      mobile: donation.donorDetails.mobile,
      address: donation.donorDetails.address,
      city: donation.donorDetails.city,
      state: donation.donorDetails.state,
      postalCode: donation.donorDetails.postalCode,
      country: donation.donorDetails.country,
      ...(includePan && donation.donorDetails.panEncrypted ? { pan: '****' } : {}),
    },
    isAnonymous: donation.isAnonymous,
    consentDonorWall: donation.consentDonorWall,
    consentCommunication: donation.consentCommunication,
    taxReceiptRequested: donation.taxReceiptRequested,
    eligibleAmountPaise: donation.eligibleAmountPaise,
    nonEligibleAmountPaise: donation.nonEligibleAmountPaise,
    financialYear: donation.financialYear,
    offlineReference: donation.offlineReference,
    paymentId: donation.paymentId?.toString(),
    refundedAmountPaise: donation.refundedAmountPaise,
    notes: donation.notes,
    campaignId: donation.campaignId?.toString(),
    paidAt: donation.paidAt?.toISOString(),
    createdAt: donation.createdAt.toISOString(),
    updatedAt: donation.updatedAt.toISOString(),
  };
}

export function toDonorProfileDto(profile: IDonorProfile): DonorProfile {
  return {
    id: profile._id.toString(),
    userId: profile.userId.toString(),
    totalDonatedPaise: profile.totalDonatedPaise,
    donationCount: profile.donationCount,
    preferredLanguage: profile.preferredLanguage,
    communicationConsent: profile.communicationConsent,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

export function getFinancialYear(date = new Date()): string {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const startMonth = 4; // April
  if (month >= startMonth) {
    return `${year}-${(year + 1).toString().slice(-2)}`;
  }
  return `${year - 1}-${year.toString().slice(-2)}`;
}

export function amountInWords(paise: number): string {
  const rupees = Math.floor(paise / 100);
  if (rupees === 0) return 'Zero Rupees Only';
  return `${rupees.toLocaleString('en-IN')} Rupees Only`;
}
