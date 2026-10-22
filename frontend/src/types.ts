export interface AuditLog {
  id: string;
  stage: string;
  vendor: string | null;
  status: string;
  message: string | null;
  payload: string | null;
  createdAt: string;
}

export interface Application {
  id: string;
  fullName: string;
  dateOfBirth: string;
  mobile: string;
  email: string;
  pan: string;
  aadhaarLast4?: string | null;
  employmentType: "SALARIED" | "SELF_EMPLOYED";
  employerName?: string | null;
  monthlyIncome: number;
  requestedAmount: number;
  requestedTenureMonths: number;
  status: string;
  rejectionReason?: string | null;
  creditScore?: number | null;
  riskCategory?: string | null;
  offerAmount?: number | null;
  offerTenureMonths?: number | null;
  offerInterestRate?: number | null;
  offerEmi?: number | null;
  offerAccepted: boolean;
  disbursalUtr?: string | null;
  createdAt: string;
  auditLogs?: AuditLog[];
}

// The ordered journey stages shown in the tracker.
export const JOURNEY: { status: string; label: string; action?: string; endpoint?: string }[] = [
  { status: "OFFER_GENERATED", label: "Offer generated", action: "Accept offer", endpoint: "accept-offer" },
  { status: "OFFER_ACCEPTED", label: "Offer accepted", action: "Verify employment", endpoint: "employment" },
  { status: "EMPLOYMENT_VERIFIED", label: "Employment verified", action: "Run KYC", endpoint: "kyc" },
  { status: "KYC_VERIFIED", label: "KYC verified", action: "Penny drop", endpoint: "penny-drop" },
  { status: "BANK_VERIFIED", label: "Bank account verified", action: "Register eMandate", endpoint: "emandate" },
  { status: "EMANDATE_REGISTERED", label: "eMandate registered", action: "Generate & eSign", endpoint: "esign" },
  { status: "ESIGN_COMPLETED", label: "Agreement e-signed", action: "Disburse loan", endpoint: "disburse" },
  { status: "DISBURSED", label: "Loan disbursed 🎉" },
];
