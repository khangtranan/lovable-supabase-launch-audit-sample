#!/usr/bin/env bash
# Re-runs the same E2E suite on the original app ("before") and on the fixed app ("after").
# Needs: app/.env.local pointing at a Supabase project with app/supabase/migrations applied
# (see README), and `npm install` in app/ and e2e/.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
# The "setup:" commit is the original app plus only the env-var change (no fixes).
BASE=$(git -C "$ROOT" log --format=%h --grep='^setup:' -1)
rm -rf "$ROOT/app-before"
git -C "$ROOT" worktree add -f "$ROOT/app-before" "$BASE" >/dev/null
ln -s "$ROOT/app/node_modules" "$ROOT/app-before/node_modules"
cp "$ROOT/app/.env.local" "$ROOT/app-before/.env.local"
cd "$ROOT/e2e"
echo "== BEFORE (commit $BASE)"; APP_DIR="$ROOT/app-before" RUN_TAG=before npx playwright test || true
echo "== AFTER (current app/)"; APP_DIR="$ROOT/app" RUN_TAG=after npx playwright test || true
git -C "$ROOT" worktree remove --force "$ROOT/app-before"
node -e '
for (const t of ["before","after"]) {
  const r = require("./results-"+t+".json"); const out = {};
  const walk = s => { (s.specs||[]).forEach(sp => sp.tests.forEach(x => out[sp.title.split(" ")[0]] = x.status === "expected" ? "pass" : x.status === "unexpected" ? "FAIL" : x.status)); (s.suites||[]).forEach(walk); };
  r.suites.forEach(walk); console.log(t.padEnd(7), JSON.stringify(out));
}'
