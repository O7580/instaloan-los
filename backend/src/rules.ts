// ---------------------------------------------------------------------------
// Pure underwriting rules
// ---------------------------------------------------------------------------
// Kept free of Prisma and vendor calls so they can be unit-tested and
// mutation-tested directly. The BRE (bre.ts) calls these and turns a
// returned reason into a rejection.
// ---------------------------------------------------------------------------

import { RULES } from "./constants.js";

// Income rule: reject below the minimum; an income exactly at the minimum passes.
// Returns the rejection reason, or null when the rule passes.
export function incomeRuleRejection(monthlyIncome: number): string | null {
  if (monthlyIncome < RULES.MIN_MONTHLY_INCOME) {
    return `Monthly income below minimum ₹${RULES.MIN_MONTHLY_INCOME}`;
  }
  return null;
}
