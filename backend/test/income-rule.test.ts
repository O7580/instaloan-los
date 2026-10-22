// Unit tests for the income rule. Set INCOME_RULE_UNDER_TEST to a module path
// to run the same tests against a mutant (see scripts/check-mutants.mjs).

import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { RULES } from "../src/constants.js";

const target = process.env.INCOME_RULE_UNDER_TEST
  ? pathToFileURL(path.resolve(process.env.INCOME_RULE_UNDER_TEST)).href
  : new URL("../src/rules.ts", import.meta.url).href;
const { incomeRuleRejection } = (await import(target)) as typeof import("../src/rules.js");

const MIN = RULES.MIN_MONTHLY_INCOME;

test("income one rupee below the minimum is rejected", () => {
  assert.equal(incomeRuleRejection(MIN - 1), `Monthly income below minimum ₹${MIN}`);
});

test("income exactly at the minimum passes (boundary)", () => {
  assert.equal(incomeRuleRejection(MIN), null);
});

test("income well above the minimum passes", () => {
  assert.equal(incomeRuleRejection(MIN * 4), null);
});

test("zero income is rejected", () => {
  assert.notEqual(incomeRuleRejection(0), null);
});
