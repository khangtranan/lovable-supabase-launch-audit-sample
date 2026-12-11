# Sample launch audit — ToolKit Pro (Lovable + Supabase)

A sample "test + fix before launch" audit of a real app built with Lovable and Supabase. Start with **[REPORT.pdf](REPORT.pdf)** (or [REPORT.md](REPORT.md)).

- **17 automated browser tests** (Playwright) of the app's main flows, plus data-access checks that use two real test users.
- **7 findings**, ranked by severity. The 2 worst are fixed: Delete Account wiped user data, and the list didn't update after add/edit/delete.
- **Before: 5 failing → After: 0 failing.** The same tests ran on the original code and on the fixed code ([results-before.json](e2e/results-before.json), [results-after.json](e2e/results-after.json), [run-log.txt](run-log.txt)).

> This is a sample on an open-source app, not a client project. The app's author was not involved.

```
├── REPORT.md / REPORT.pdf    findings, severity, before/after table
├── run-before-after.sh       re-runs the same suite on the original and the fixed commit
├── run-log.txt               output of the last before/after run
├── app/                      the audited app; its full history is in git log (original → setup → fix commits)
├── e2e/                      Playwright suite (17 tests), PDF and image builders, last results
│   └── tests/                01-auth, 02-tools, 03-access (RLS), 04-account
└── gig/gallery/              summary images
```

## Run it yourself

1. Create an empty Supabase project. In the SQL editor, run every file in `app/supabase/migrations/` in order.
2. In Authentication:
   - Turn off **Confirm email** (Sign In / Providers), so tests can sign up throwaway `@example.com` users.
   - Raise **Rate limit for sign-ups and sign-ins** (Rate Limits). The default is 30 per 5 min, and one before/after run needs about 75.
3. Create `app/.env.local`:
   ```
   VITE_SUPABASE_URL=https://<your-project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```
4. Install and run:
   ```bash
   (cd app && npm install --ignore-scripts)
   (cd e2e && npm install && npx playwright install chromium)
   ./run-before-after.sh            # ~3–4 min; HTML reports, screenshots, video and traces land in e2e/
   ```

The audit commits in the app's history:

| Commit | Change |
|---|---|
| `3184973 setup:` | Read the Supabase URL and key from env. This is the "before" state. |
| `68c5c24 fix(BUG-01)` | Share one tools state, so add/pin/edit/delete update the list. |
| `8602da4 fix(BUG-02)` | Delete the account server-side in one transaction (`delete_my_account` RPC + migration). |

## Credits and license

The app is [udaykrizzz19/Tool-Kit-Pro](https://github.com/udaykrizzz19/Tool-Kit-Pro), licensed Apache-2.0 (see `app/LICENSE`), and keeps its original commit history. Modified files are marked in the commits above and listed in REPORT.md, section 5. The audit material (report, tests, scripts, images) is new work.
