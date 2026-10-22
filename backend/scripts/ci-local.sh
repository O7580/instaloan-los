#!/usr/bin/env bash
# Runs the steps of .github/workflows/backend-ci.yml on a clean copy of backend/.
#   bash backend/scripts/ci-local.sh backend "label" ["shell edit to apply to the copy first"]
# Exit 0 = job passed. Use it while the repo has no GitHub remote.
set -u
SRC="$1"; LABEL="$2"; W=$(mktemp -d); mkdir -p "$W/backend"
rsync -a --exclude node_modules "$SRC/" "$W/backend/"
[ -n "${3:-}" ] && (cd "$W/backend" && eval "$3")
cd "$W/backend"
echo "## $LABEL — $(date '+%Y-%m-%d %H:%M') — node $(node --version)"
status=0
for s in "npm ci" "npm run typecheck" "npm test" "npm run test:mutants"; do
  out=$(bash -c "$s" 2>&1); code=$?
  echo "\$ $s  → exit $code"
  case "$s" in
    "npm ci") echo "$out" | grep -E "^added" ;;
    "npm test") echo "$out" | grep -E "^(ok|not ok)|^# (pass|fail)" ;;
    "npm run test:mutants") echo "$out" | grep -E "KILLED|SURVIVED|ERROR|^Mutants" ;;
  esac
  if [ $code -ne 0 ]; then echo "JOB FAILED at: $s (later steps skipped, as GitHub Actions would)"; status=1; break; fi
done
[ $status -eq 0 ] && echo "JOB PASSED"
rm -rf "$W"; exit $status
