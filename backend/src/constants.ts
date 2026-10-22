// Central place for the "enum" values stored as strings in SQLite,
// plus the state-machine definition for the loan journey.

export const EmploymentType = {
  SALARIED: "SALARIED",
  SELF_EMPLOYED: "SELF_EMPLOYED",
} as const;

export const RiskCategory = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
} as const;

// The 7-stage journey from the BRD, expressed as application statuses.
export const Status = {
  INITIATED: "INITIATED",
  REJECTED: "REJECTED",
  OFFER_GENERATED: "OFFER_GENERATED",
  OFFER_ACCEPTED: "OFFER_ACCEPTED",
  EMPLOYMENT_VERIFIED: "EMPLOYMENT_VERIFIED",
  KYC_VERIFIED: "KYC_VERIFIED",
  BANK_VERIFIED: "BANK_VERIFIED",
  EMANDATE_REGISTERED: "EMANDATE_REGISTERED",
  ESIGN_COMPLETED: "ESIGN_COMPLETED",
  DISBURSED: "DISBURSED",
} as const;

export type StatusValue = (typeof Status)[keyof typeof Status];

// Each stage endpoint may only run when the application is in the
// required prior status. This enforces straight-through processing order.
export const STAGE_PRECONDITION: Record<string, StatusValue> = {
  "accept-offer": Status.OFFER_GENERATED,
  "employment": Status.OFFER_ACCEPTED,
  "kyc": Status.EMPLOYMENT_VERIFIED,
  "penny-drop": Status.KYC_VERIFIED,
  "emandate": Status.BANK_VERIFIED,
  "esign": Status.EMANDATE_REGISTERED,
  "disburse": Status.ESIGN_COMPLETED,
};

// Underwriting thresholds (tune these to demo different outcomes).
export const RULES = {
  MIN_CREDIT_SCORE: 650,
  MIN_MONTHLY_INCOME: 15000,
  MAX_LOAN_AMOUNT: 1500000,
};
