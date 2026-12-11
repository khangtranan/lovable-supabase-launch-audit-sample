# Launch Audit — ToolKit Pro (sample)

**What this is:** a sample "pre-launch audit + fix" on a real app built with Lovable + Supabase. It shows the deliverable a client receives.
**App audited:** [udaykrizzz19/Tool-Kit-Pro](https://github.com/udaykrizzz19/Tool-Kit-Pro), Apache-2.0, commit `55f7eac` (Aug 2025). This is not a client engagement, and the app's author was not involved.
**Audit date:** 11 Dec 2026 · **Environment:** local Vite dev server + a dedicated Supabase test project (migrations from the repo, email confirmation off and the sign-up rate limit raised so tests can create throwaway users) · **Browser:** Chromium (Playwright 1.66)

---

## 1. Summary

| | Before fixes | After fixes |
|---|---|---|
| E2E tests (17) | **5 failing**, 1 known-open | **0 failing**, 1 known-open |
| Critical / High bugs open | 1 / 1 | 0 / 0 |

- **Critical: "Delete Account" destroys the user's data, then reports failure and keeps the account** (BUG-02). Fixed.
- **High: Add, pin, edit and delete don't show on screen until the page is reloaded** (BUG-01). Four core actions looked broken. Fixed.
- **Access control holds.** Row-level security was *verified with two real users* (T13, T14), not only scanned: user B cannot read, change, delete or forge user A's tools, and anonymous visitors see nothing.
- Five further issues are reported with a recommended fix (section 3). BUG-03 is kept as a failing "known-open" test, so the suite will flag it when it is fixed.

> A built-in security scan would not catch BUG-01 or BUG-02. The database policies are correct; the bugs are in how the app *behaves*. Only clicking through the flows found them.

## 2. How to re-run (evidence you can reproduce)

```bash
(cd e2e && npm install)   # Playwright 1.66 + supabase-js
./run-before-after.sh     # same 17 tests: original commit, then fixed commit
```
Outputs `e2e/results-before.json`, `e2e/results-after.json`, HTML reports in `e2e/report-html-before/` and `e2e/report-html-after/`, plus screenshots, videos and traces of every failure in `e2e/test-results-before/`. Each test creates its own throwaway users, so runs don't interfere.

## 3. Findings

Severity: **Critical** = data loss or security · **High** = core feature broken · **Medium** = users get stuck or misled · **Low** = polish / accessibility.

### BUG-02 · Critical · Delete Account wipes the user's data, then fails and keeps the account — FIXED
- **Steps:** Settings → Delete Account → "Yes, delete my account".
- **Expected:** the account and its data are deleted, or nothing changes.
- **Actual:** the page first deletes every tool from the database, then calls `supabase.auth.admin.deleteUser()`. That needs the service-role key, so it always fails in the browser. The user sees "Error" and can still log in, but **all their tools are gone**. The profile row is not deleted either: the table has no DELETE policy, so that step fails silently.
- **Test:** T15 (failed before: *"deletion 'failed' but the user's tools were already wiped"*).
- **Fix:** new migration `supabase/migrations/20261211120000_delete_my_account.sql` adds a `SECURITY DEFINER` function that deletes only `auth.uid()`'s own user. Profiles, tools and favorites go with it through the existing `ON DELETE CASCADE`. `Settings.tsx` now makes this one call, so the delete either fully succeeds or changes nothing. A regression test (T17) checks that anonymous calls are refused and that one user cannot affect another.

### BUG-01 · High · List doesn't update after Add / Pin / Edit / Delete — FIXED
- **Steps:** Quick Add Tool → fill in → Add Tool. Or pin, edit or delete a card.
- **Expected:** the list changes immediately.
- **Actual:** a "Success" toast appears but the list stays the same. A deleted card stays visible, a pinned tool doesn't move to "Pinned Tools", and an edited name doesn't change. Everything is saved, but it only shows after a reload, so users repeat actions and create duplicates.
- **Root cause:** `useTools()` keeps its own `useState`, and `Index`, `QuickAddTool`, `ToolCard` and `ToolEditModal` each called it separately. That gives four separate copies of the list, and the page only displays its own copy.
- **Tests:** T06, T10, T11, T12 (all failed before).
- **Fix:** the state now lives in one `ToolsProvider` (`src/hooks/useTools.ts`), wrapped around the dashboard in `App.tsx`. Component code is unchanged.

### BUG-03 · Medium · Password change does not ask for the current password — OPEN (known-open test T16)
Settings changes the password using only the session. Anyone at an unlocked computer, or holding a stolen session, can take over the account. The form even has a `currentPassword` state that is never shown or used.
**Recommended fix:** show the field, re-authenticate with `signInWithPassword(email, current)` before `updateUser`. Also turn on Supabase's "Secure password change" setting.

### BUG-04 · Medium · "Forgot Password?" does nothing (code review)
`Auth.tsx` line 225: the button has no handler, so a user who forgets their password has no way back in.
**Recommended fix:** call `supabase.auth.resetPasswordForEmail()` and add an `/update-password` route.

### BUG-05 · Medium · Sign-up says "Account created! Welcome" even when email confirmation is required (code review)
With Supabase's default "Confirm email" on, `signUp` returns no session. The app still shows "Welcome" and sends the user to `/`, which sends them straight back to `/auth` with no explanation.
**Recommended fix:** if `data.session` is null, show "Check your inbox to confirm your email".

### BUG-06 · Low · Icon-only buttons have no accessible name
Open, Copy, Share, Edit, Pin and Delete on each card are icons with tooltips but no `aria-label`. Screen readers announce them as "button". This is also why tests had to locate them by icon class.
**Recommended fix:** add an `aria-label` to each button.

### BUG-07 · Low · "Remember me" checkbox has no effect
It is not connected to anything; sessions are always persisted.
**Recommended fix:** remove it, or switch session storage based on it.

## 4. Test inventory

| ID | Flow | Before | After |
|---|---|---|---|
| T01 | Visitor is redirected to /auth | pass | pass |
| T02 | Register → dashboard greets by name | pass | pass |
| T03 | Register with empty field → error | pass | pass |
| T04 | Wrong password → error | pass | pass |
| T05 | Sign out → routes protected again | pass | pass |
| T06 | Quick Add shows new tool without reload | **FAIL** (BUG-01) | pass |
| T07 | Added tool persists, tags kept | pass | pass |
| T08 | Search by name and tag | pass | pass |
| T09 | Category filter | pass | pass |
| T10 | Pin moves tool to Pinned | **FAIL** (BUG-01) | pass |
| T11 | Edit updates card | **FAIL** (BUG-01) | pass |
| T12 | Delete removes card | **FAIL** (BUG-01) | pass |
| T13 | RLS: other user / anonymous cannot read, update or delete | pass | pass |
| T14 | RLS: cannot create a row owned by another user | pass | pass |
| T15 | Delete Account is all-or-nothing | **FAIL** (BUG-02) | pass |
| T16 | Password change needs current password | known-open (BUG-03) | known-open |
| T17 | delete_my_account cannot be abused (regression) | pass\* | pass |

\* T17 tests the new database function directly. The database is shared by both runs, so it passes on the original code too.

## 5. Changes made (git history in `app/`)

1. `setup:` read the Supabase URL and key from `.env.local`, so the app talks to the audit test project and not the author's live one.
2. `fix(BUG-01):` shared `ToolsProvider`.
3. `fix(BUG-02):` `delete_my_account()` migration, plus `Settings.tsx` and type update.

Not in scope: performance, SEO, visual design, edge functions (the app has none), payments (none).
