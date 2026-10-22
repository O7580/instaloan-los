# Mutants

## Executive summary

This folder holds deliberately broken copies of the loan underwriting rules. Each one exists to prove the tests would notice that specific bug. Right now there is one: a copy of the minimum-income rule that wrongly rejects an applicant earning exactly the minimum. The tests catch it, and CI fails if they ever stop catching it.

## Log — 2026-10-21 (written by Claude, the coding agent)

I pulled the income rule out of `bre.ts` into a small pure function, `src/rules.ts` `incomeRuleRejection`, so it could be tested without the database. `bre.ts` behaves the same and still type-checks.

The mutant, `BROKEN-income-rule.ts`, flips `<` to `<=`. That's the classic off-by-one, and it would turn away a ₹15,000 applicant. Of the four new tests, only the boundary test ("income exactly at the minimum passes") kills it. That tells me the other three, on their own, would have let this bug ship.

My first version of `scripts/check-mutants.mjs` had a hole: a mutant that failed to import also made the suite fail, so it would have been counted as "killed". I tightened it so only a failure of a *named* test counts. Then I proved all three outcomes on purpose: a syntax-error mutant reports ERROR, an unchanged copy reports SURVIVED, and the real mutant reports KILLED.

LOS has no git remote, so the CI workflow (`.github/workflows/backend-ci.yml`) has never run on GitHub. I ran its four steps on a clean copy of `backend/` instead (`scripts/ci-local.sh`). Output is in `ci-run-2026-10-21.txt`:
- On the real tree the job passed.
- With the boundary test deleted, it failed at `test:mutants` because the mutant survived. That failure is the evidence the check has teeth.

## Not done / open

- **Not run on real GitHub Actions** (no remote). The first push will be the first real run.
- `npm ci` reports 4 pre-existing vulnerabilities in production dependencies (1 critical: `proxy-addr`, via Express). Not touched here; `npm audit fix` is the suggested fix.
- Only the income rule has a mutant. The credit-score cutoff (`bre.ts`, `MIN_CREDIT_SCORE`) and the offer pricing are still unguarded.

## Files

| File | Role |
|---|---|
| `BROKEN-income-rule.ts` | the mutant (`<` → `<=`) |
| `../income-rule.test.ts` | the tests; `INCOME_RULE_UNDER_TEST` points them at a mutant |
| `../../scripts/check-mutants.mjs` | runs the suite against every `BROKEN-*` mutant; exit 1 on survive/error |
| `../../scripts/ci-local.sh` | runs the CI workflow's steps locally |
| `ci-run-2026-10-21.txt` | the two local CI runs above, verbatim |

```bash
npm test               # unit tests
npm run test:mutants   # every mutant must be killed
```
