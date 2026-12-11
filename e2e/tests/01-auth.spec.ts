import { test, expect } from '@playwright/test';
import { createUser, loginUI, newCreds } from './helpers';

test.describe('Auth', () => {
  test('T01 visitor opening / is sent to /auth', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/auth$/);
    await expect(page.locator('#login-email')).toBeVisible();
  });

  test('T02 new user can register and lands on the dashboard greeted by name', async ({ page }) => {
    const c = newCreds('reg');
    await page.goto('/auth');
    await page.getByRole('button', { name: 'Register' }).click();
    await page.locator('#signup-name').fill(c.fullName);
    await page.locator('#signup-email').fill(c.email);
    await page.locator('#signup-password').fill(c.password);
    await page.getByRole('combobox').click();
    await page.getByRole('option', { name: 'Technical' }).click();
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(`Welcome, ${c.fullName}!`)).toBeVisible();
  });

  test('T03 register with an empty field shows "Missing Information"', async ({ page }) => {
    await page.goto('/auth');
    await page.getByRole('button', { name: 'Register' }).click();
    await page.locator('#signup-name').fill('No Purpose');
    await page.locator('#signup-email').fill(newCreds('x').email);
    await page.locator('#signup-password').fill('Whatever-123');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByText('Missing Information', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/auth$/);
  });

  test('T04 wrong password is rejected with a clear error', async ({ page }) => {
    const u = await createUser('wrongpw');
    await page.goto('/auth');
    await page.locator('#login-email').fill(u.email);
    await page.locator('#login-password').fill(u.password + 'x');
    await page.getByRole('button', { name: 'Login', exact: true }).last().click();
    await expect(page.getByText('Login Failed', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/auth$/);
  });

  test('T05 sign out ends the session; / is protected again', async ({ page }) => {
    const u = await createUser('logout');
    await loginUI(page, u);
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/auth$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/auth$/);
  });
});
