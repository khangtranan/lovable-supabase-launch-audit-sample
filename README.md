# Sample launch audit — ToolKit Pro (Lovable + Supabase)

Portfolio sample for the "launch audit + fix" service. Read **REPORT.pdf** (or REPORT.md) first.

```
audit-demo/
├── REPORT.md / REPORT.pdf    findings, severity, before/after table
├── run-before-after.sh       re-runs the same suite on the original and the fixed commit
├── run-log.txt               output of the last before/after run
├── app/                      the audited app (git: original → setup → fix commits)
│   └── .env.local            Supabase URL + anon key of the audit test project (git-ignored)
└── e2e/                      Playwright suite (17 tests) + PDF builder
    ├── tests/                01-auth, 02-tools, 03-access (RLS), 04-account
    ├── results-before.json / results-after.json
    └── report-html-before/ report-html-after/ test-results-before/ (screenshots, video, trace)
```

## Run

```bash
(cd app && npm install --ignore-scripts)
(cd e2e && npm install)
./run-before-after.sh          # ~3–4 min
(cd e2e && node build-pdf.mjs) # rebuild REPORT.pdf after editing REPORT.md
```

To point at another Supabase project: put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `app/.env.local`, run every file in `app/supabase/migrations/` in order, turn **Confirm email** off (Authentication → Sign In / Providers) so tests can sign up throwaway `@example.com` users, and raise **Rate limit for sign-ups and sign-ins** (Authentication → Rate Limits; default 30 per 5 min, one before/after run needs about 75).

Credits: app by [udaykrizzz19/Tool-Kit-Pro](https://github.com/udaykrizzz19/Tool-Kit-Pro) (Apache-2.0). Changes in `app/` are listed in REPORT.md section 5.
