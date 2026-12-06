#!/usr/bin/env bash
# why: CI and local release gates need the same read-only static security checks without a Cursor skill path.
# usage: scripts/security/static-checks.sh [repo-root]
# Exit code: 0 when every check passed or was skipped; 1 when any check failed.
set -u

ROOT="${1:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
cd "$ROOT" || { echo "cannot cd to $ROOT"; exit 2; }

FAILS=0
pass() { printf 'PASS  %s\n' "$1"; }
fail() { printf 'FAIL  %s\n' "$1"; FAILS=$((FAILS + 1)); }
skip() { printf 'SKIP  %s (%s)\n' "$1" "$2"; }
have() { command -v "$1" >/dev/null 2>&1; }

# why: fixed /tmp paths let two runs overwrite each other's evidence; a private per-run dir is removed on exit.
REPORT_DIR=$(mktemp -d)
trap 'rm -rf "$REPORT_DIR"' EXIT

# A03: production dependency audit
if have npm && [ -f package-lock.json ]; then
  if npm audit --omit=dev --audit-level=high >"$REPORT_DIR/npm-audit.txt" 2>&1; then
    pass "npm audit --omit=dev (high and critical)"
  else
    fail "npm audit --omit=dev reports high or critical advisories (see npm output above)"
    tail -n 20 "$REPORT_DIR/npm-audit.txt"
  fi
else
  skip "npm audit" "npm or package-lock.json missing"
fi

# A03: every workflow action pinned to a 40-char SHA
UNPINNED=$(grep -RhnE '^\s*-?\s*uses:\s*[^#[:space:]]+@' .github/workflows 2>/dev/null \
  | grep -vE '@[0-9a-f]{40}([[:space:]]|$)' || true)
if [ -z "$UNPINNED" ]; then
  pass "GitHub Actions pinned to commit SHAs"
else
  fail "unpinned GitHub Actions:"
  printf '%s\n' "$UNPINNED"
fi

# A03: lockfile committed
if git ls-files --error-unmatch package-lock.json >/dev/null 2>&1; then
  pass "package-lock.json is tracked"
else
  fail "package-lock.json is not tracked by git"
fi

# A05: string-built SQL with interpolation
# why: perl slurps each file so a template literal that opens on one line and interpolates on a later line is still caught; grep is line-based and missed that.
SQL_HITS=$(find apps libs -name '*.ts' -not -path '*/node_modules/*' -exec perl -0777 -ne '
  while (/\bquery(?:<[^>(]*>)?\(\s*`[^`]*\$\{/g) {
    my $line = (substr($_, 0, $-[0]) =~ tr/\n//) + 1;
    print "$ARGV:$line: query template literal with interpolation\n";
  }' {} + 2>/dev/null || true)
if [ -z "$SQL_HITS" ]; then
  pass "no template-literal SQL with interpolation"
else
  fail "template-literal SQL with \${} (review, must use bound parameters):"
  printf '%s\n' "$SQL_HITS"
fi

# A05: XSS sinks (review list; each must be sanitized or static)
XSS_HITS=$(grep -RnE 'dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML' apps libs --include='*.ts' --include='*.tsx' --include='*.js' 2>/dev/null \
  | grep -v node_modules || true)
if [ -z "$XSS_HITS" ]; then
  pass "no HTML sinks"
else
  printf 'INFO  HTML sinks to review (each must be sanitized or static):\n'
  printf '%s\n' "$XSS_HITS"
fi

# A09: secret-looking values in log statements
LOG_HITS=$(grep -RnE 'log(ger)?\.(info|warn|error|debug)\(.*(password|passwordHash|sessionToken|csrf|resetToken|apiKey|secret|pan|cvv)' apps libs --include='*.ts' 2>/dev/null || true)
if [ -z "$LOG_HITS" ]; then
  pass "no secret names in log calls"
else
  fail "log call mentions a secret-like name (verify the value is not logged):"
  printf '%s\n' "$LOG_HITS"
fi

# A02: known placeholder secrets must not appear outside tests.
# invariant: Stripe-style test PAN 4242… is product demo data (fake payments), not a credential — do not flag it here.
DEV_HITS=$(grep -RnE 'dev-webhook-secret|password1' apps libs scripts .github 2>/dev/null \
  | grep -vE '\.test\.|\.spec\.|/test/|smoke|e2e|fixtures|scripts/security/static-checks\.sh' || true)
if [ -z "$DEV_HITS" ]; then
  pass "no placeholder secrets outside tests"
else
  fail "placeholder secret outside tests (verify it is not used in production):"
  printf '%s\n' "$DEV_HITS"
fi

# Optional local tools (CI runs dedicated jobs for these)
if have gitleaks; then
  if gitleaks detect --no-banner --redact --source . >"$REPORT_DIR/gitleaks.txt" 2>&1; then
    pass "gitleaks (full history)"
  else
    fail "gitleaks found secrets (output redacted):"
    tail -n 20 "$REPORT_DIR/gitleaks.txt"
  fi
else
  skip "gitleaks" "not installed locally; CI job secrets covers this"
fi

if have semgrep; then
  if semgrep --config p/owasp-top-ten --error --quiet . >"$REPORT_DIR/semgrep.txt" 2>&1; then
    pass "semgrep p/owasp-top-ten"
  else
    fail "semgrep reported findings:"
    tail -n 20 "$REPORT_DIR/semgrep.txt"
  fi
else
  skip "semgrep" "not installed locally; CI job sast covers this"
fi

if have trivy && have docker && [ -f Dockerfile ]; then
  if trivy fs --severity HIGH,CRITICAL --exit-code 1 --quiet . >"$REPORT_DIR/trivy.txt" 2>&1; then
    pass "trivy fs (HIGH, CRITICAL)"
  else
    fail "trivy reported HIGH or CRITICAL issues:"
    tail -n 20 "$REPORT_DIR/trivy.txt"
  fi
else
  skip "trivy" "not installed locally or no root Dockerfile; CI job image covers this"
fi

echo
if [ "$FAILS" -eq 0 ]; then
  echo "static-checks: no failures"
  exit 0
fi
echo "static-checks: $FAILS failure(s)"
exit 1
