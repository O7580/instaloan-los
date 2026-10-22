// MUTANT — deliberately broken copy of src/rules.ts. Never import from src/.
//
// Mutation: boundary slip, `<` → `<=`. An applicant earning exactly the
// minimum (₹15,000) is now rejected. The test suite must fail against this
// file; `npm run test:mutants` checks that it does ("killed").

import { RULES } from "../../src/constants.js";

export function incomeRuleRejection(monthlyIncome: number): string | null {
  if (monthlyIncome <= RULES.MIN_MONTHLY_INCOME) {
    return `Monthly income below minimum ₹${RULES.MIN_MONTHLY_INCOME}`;
  }
  return null;
}
