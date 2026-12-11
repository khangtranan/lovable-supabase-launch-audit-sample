import { test, expect } from '@playwright/test';
import { createUser, loginUI, seedTool, anonClient } from './helpers';

test.describe('Account settings', () => {
  test('T15 "Delete Account" either deletes the account, or fails without losing data', async ({ page }) => {
    const u = await createUser('delacct');
    await seedTool(u, { name: 'Keep me safe' });
    await loginUI(page, u);
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Delete Account' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: /yes, delete my account/i }).click();
    // Wait for the app to report an outcome.
    await expect(page.getByText(/Account Deleted|Error|Failed/).first()).toBeVisible();

    const reported = (await page.getByText('Account Deleted', { exact: true }).count()) > 0;
    const { data: tools } = await u.client.from('tools').select('id');
    const login = await anonClient().auth.signInWithPassword({ email: u.email, password: u.password });
    const accountStillExists = !login.error;

    if (reported) {
      // Told "deleted": the login must really be gone.
      expect(accountStillExists, 'app said "Account Deleted" but the user can still log in').toBe(false);
    } else {
      // Told "failed": nothing should have been deleted.
      expect(accountStillExists).toBe(true);
      expect(tools?.length, 'deletion "failed" but the user\'s tools were already wiped').toBe(1);
    }
  });

  test('T16 changing password asks for the current password', async ({ page }) => {
    // BUG-03 is reported but deliberately NOT fixed in this sample: the test stays as
    // living documentation and will start failing (= "unexpected pass") once it is fixed.
    test.fail(true, 'BUG-03 open: password change does not re-check the current password');
    const u = await createUser('pwchange');
    await loginUI(page, u);
    await page.goto('/settings');
    // A stolen/unattended session should not be enough to take over the account.
    const current = page.locator('#currentPassword');
    await expect(current, 'no current-password field is shown').toBeVisible();
    await page.locator('#newPassword').fill('Brand-new-pass-1');
    await page.locator('#confirmPassword').fill('Brand-new-pass-1');
    await current.fill('definitely-wrong');
    await page.getByRole('button', { name: /Update Password/ }).click();
    const login = await anonClient().auth.signInWithPassword({ email: u.email, password: u.password });
    expect(login.error, 'password was changed without the correct current password').toBeNull();
  });
});

test.describe('Fix regression guard', () => {
  test('T17 delete_my_account: anonymous call is refused; one user cannot affect another', async () => {
    const { error: anonErr } = await anonClient().rpc('delete_my_account');
    expect(anonErr).not.toBeNull();

    const a = await createUser('rpcA');
    const b = await createUser('rpcB');
    await seedTool(b, { name: 'B keeps this' });
    const { error } = await a.client.rpc('delete_my_account');
    expect(error).toBeNull();

    const loginA = await anonClient().auth.signInWithPassword({ email: a.email, password: a.password });
    expect(loginA.error).not.toBeNull();
    const { data: bTools } = await b.client.from('tools').select('name');
    expect(bTools?.map((t) => t.name)).toEqual(['B keeps this']);
  });
});
