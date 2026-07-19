export type DonationStatus =
  | 'created'
  | 'pending'
  | 'successful'
  | 'failed'
  | 'cancelled'
  | 'refund_pending'
  | 'partially_refunded'
  | 'refunded';

export type DonationPaymentMethod =
  | 'razorpay'
  | 'cash'
  | 'cheque'
  | 'bank_transfer'
  | 'upi'
  | 'in_kind';

export interface DonorDetails {
  name: string;
  email: string;
  mobile: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
  pan?: string;
}

export interface Donation {
  id: string;
  donationNumber: string;
  receiptNumber?: string;
  userId?: string;
  status: DonationStatus;
  paymentMethod: DonationPaymentMethod;
  amountPaise: number;
  currency: string;
  purpose: string;
  donorDetails: DonorDetails;
  isAnonymous: boolean;
  consentDonorWall: boolean;
  consentCommunication: boolean;
  taxReceiptRequested: boolean;
  eligibleAmountPaise?: number;
  nonEligibleAmountPaise?: number;
  financialYear?: string;
  offlineReference?: string;
  paymentId?: string;
  refundedAmountPaise?: number;
  notes?: string;
  campaignId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DonorProfile {
  id: string;
  userId: string;
  totalDonatedPaise: number;
  donationCount: number;
  preferredLanguage: 'en' | 'hi';
  communicationConsent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DonorPortalData {
  profile: DonorProfile;
  donations: Donation[];
  totalDonatedPaise: number;
}

export interface DonationReceiptInfo {
  receiptNumber: string;
  receiptDate: string;
  financialYear: string;
  donorName: string;
  amountPaise: number;
  purpose: string;
  paymentMethod: string;
  isValid: boolean;
}

export interface PublicDonationVerification {
  receiptNumber: string;
  donorName: string;
  amountPaise: number;
  purpose: string;
  receiptDate: string;
  financialYear: string;
  isValid: boolean;
}
