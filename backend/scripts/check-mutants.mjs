#!/usr/bin/env node
// check-mutants.mjs — run the test suite against each mutant; every mutant
// must make a named test FAIL ("killed"). A mutant the suite passes
// ("survived") means the tests cannot see that bug. A mutant that crashes the
// suite before any test runs (import/syntax error) is an ERROR, not a kill —
// otherwise a broken mutant file would look like a strong test suite.
//
//   node scripts/check-mutants.mjs                 # registered mutants
//   node scripts/check-mutants.mjs <mutant.ts>…    # ad-hoc income-rule mutants (self-test)
//
// Exit 0 only when every mutant is killed.

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INCOME = { env: "INCOME_RULE_UNDER_TEST", tests: "test/income-rule.test.ts" };
const REGISTERED = [
  { file: "test/mutants/BROKEN-income-rule.ts", ...INCOME },   // Claude's, 2026-10-21: `<` → `<=`
  { file: "test/mutants/BROKEN-income-limit.ts", ...INCOME },  // Omkar's, 2026-10-22: limit 15,000 → 1,500
];

const adHoc = process.argv.slice(2);
const MUTANTS = adHoc.length ? adHoc.map((file) => ({ file, ...INCOME })) : REGISTERED;

if (!adHoc.length) {
  // Guard: every BROKEN-* file on disk must be registered above.
  const onDisk = readdirSync(path.join(ROOT, "test/mutants")).filter((f) => f.startsWith("BROKEN-"));
  const unregistered = onDisk.filter((f) => !REGISTERED.some((m) => m.file.endsWith(f)));
  if (unregistered.length) {
    console.error(`✗ unregistered mutant(s): ${unregistered.join(", ")}`);
    process.exit(1);
  }
}

let bad = 0;
for (const m of MUTANTS) {
  const run = spawnSync(process.execPath, ["--import", "tsx", "--test", m.tests], {
    cwd: ROOT,
    env: { ...process.env, [m.env]: path.resolve(ROOT, m.file) },
    encoding: "utf8",
  });
  const out = run.stdout + run.stderr;
  // A named test failure looks like "not ok 2 - income exactly at …"; a file-level
  // crash names the test file itself ("not ok 1 - test/income-rule.test.ts").
  const namedFailures = [...out.matchAll(/^not ok \d+ - (.+)$/gm)].map((x) => x[1]).filter((n) => !/\.test\.ts$/.test(n.trim()));
  if (run.status === 0) { bad++; console.log(`✗ SURVIVED ${m.file} (suite passed against the mutant)`); }
  else if (namedFailures.length) console.log(`✓ KILLED   ${m.file} (caught by: ${namedFailures.join("; ")})`);
  else { bad++; console.log(`✗ ERROR    ${m.file} (suite crashed before any test ran — not a kill)`); }
}
console.log(`\nMutants: ${MUTANTS.length - bad} killed · ${bad} survived or errored`);
process.exit(bad ? 1 : 0);
