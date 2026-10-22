// ---------------------------------------------------------------------------
// Business Rule Engine (BRE) + Underwriting
// ---------------------------------------------------------------------------
// The BRE is the orchestrator described in the BRD: it fans out to the
// eligibility vendors, applies underwriting rules, and produces a loan offer.
// ---------------------------------------------------------------------------

import { prisma } from "./db.js";
import { RiskCategory, RULES, Status } from "./constants.js";
import { incomeRuleRejection } from "./rules.js";
import {
  creditBureau,
  fraudCheck,
  panValidation,
  posidexIdentity,
  sanctionsPepCheck,
  VendorResult,
} from "./vendors.js";

// Persist a vendor call / decision to the immutable audit trail.
export async function audit(
  applicationId: string,
  stage: string,
  r: VendorResult | { vendor?: string; pass: boolean; message: string; data?: unknown }
) {
  await prisma.auditLog.create({
    data: {
      applicationId,
      stage,
      vendor: r.vendor ?? null,
      status: r.pass ? "PASS" : "FAIL",
      message: r.message,
      payload: JSON.stringify("data" in r ? r.data : {}),
    },
  });
}

function riskFromScore(score: number): string {
  if (score >= 750) return RiskCategory.LOW;
  if (score >= 700) return RiskCategory.MEDIUM;
  return RiskCategory.HIGH;
}

// EMI = P * r * (1+r)^n / ((1+r)^n - 1)
function calcEmi(principal: number, annualRatePct: number, months: number): number {
  const r = annualRatePct / 12 / 100;
  const pow = Math.pow(1 + r, months);
  return Math.round((principal * r * pow) / (pow - 1));
}

interface Applicant {
  id: string;
  pan: string;
  fullName: string;
  monthlyIncome: number;
  requestedAmount: number;
  requestedTenureMonths: number;
}

// Runs the full eligibility fan-out and, on success, prices an offer.
// Returns the updated application record.
export async function runEligibilityAndOffer(app: Applicant) {
  const reject = async (reason: string) => {
    await prisma.loanApplication.update({
      where: { id: app.id },
      data: { status: Status.REJECTED, rejectionReason: reason },
    });
    await audit(app.id, "DECISION", { pass: false, message: `Rejected: ${reason}` });
    return prisma.loanApplication.findUnique({ where: { id: app.id } });
  };

  // 1. Identity + PAN
  const identity = await posidexIdentity(app.pan, app.fullName);
  await audit(app.id, "ELIGIBILITY", identity);
  if (!identity.pass) return reject("Identity / PAN could not be verified");

  const panRes = await panValidation(app.pan);
  await audit(app.id, "ELIGIBILITY", panRes);
  if (!panRes.pass) return reject("PAN validation failed");

  // 2. Fraud + AML
  const fraud = await fraudCheck(app.pan);
  await audit(app.id, "ELIGIBILITY", fraud);
  if (!fraud.pass) return reject("Flagged by fraud screening");

  const aml = await sanctionsPepCheck(app.fullName);
  await audit(app.id, "ELIGIBILITY", aml);
  if (!aml.pass) return reject("Failed sanctions / PEP screening");

  // 3. Bureau + underwriting rules
  const bureau = await creditBureau(app.pan);
  await audit(app.id, "ELIGIBILITY", bureau);
  const creditScore = bureau.data.creditScore as number;

  if (creditScore < RULES.MIN_CREDIT_SCORE) {
    return reject(`Credit score ${creditScore} below cutoff ${RULES.MIN_CREDIT_SCORE}`);
  }
  const incomeRejection = incomeRuleRejection(app.monthlyIncome);
  if (incomeRejection) return reject(incomeRejection);

  // 4. Price the offer
  const risk = riskFromScore(creditScore);
  const multiplier = risk === RiskCategory.LOW ? 15 : risk === RiskCategory.MEDIUM ? 10 : 6;
  const interestRate = risk === RiskCategory.LOW ? 11 : risk === RiskCategory.MEDIUM ? 14 : 18;

  const eligibleAmount = Math.min(
    app.requestedAmount,
    Math.round(app.monthlyIncome * multiplier),
    RULES.MAX_LOAN_AMOUNT
  );
  const emi = calcEmi(eligibleAmount, interestRate, app.requestedTenureMonths);

  await audit(app.id, "DECISION", {
    pass: true,
    message: `Approved. Score ${creditScore}, risk ${risk}, offer ₹${eligibleAmount} @ ${interestRate}%`,
    data: { creditScore, risk, eligibleAmount, interestRate, emi },
  });

  return prisma.loanApplication.update({
    where: { id: app.id },
    data: {
      status: Status.OFFER_GENERATED,
      creditScore,
      riskCategory: risk,
      offerAmount: eligibleAmount,
      offerTenureMonths: app.requestedTenureMonths,
      offerInterestRate: interestRate,
      offerEmi: emi,
    },
  });
}
