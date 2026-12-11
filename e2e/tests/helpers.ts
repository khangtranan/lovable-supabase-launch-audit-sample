import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { expect, Page } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as crypto from 'crypto';

dotenv.config({ path: path.resolve(__dirname, '../../app/.env.local') });
export const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
export const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY!;

export type TestUser = { email: string; password: string; fullName: string; id: string; client: SupabaseClient };

// Throwaway accounts on the audit test project only. Password is generated per run, never stored.
export function newCreds(tag = 'u') {
  const rnd = crypto.randomBytes(4).toString('hex');
  return {
    email: `qa.${tag}.${Date.now()}.${rnd}@example.com`,
    password: `Qa-${crypto.randomBytes(9).toString('base64url')}`,
    fullName: `QA ${tag.toUpperCase()} ${rnd}`,
  };
}

export function anonClient() {
  return createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function createUser(tag = 'u', purpose = 'Others'): Promise<TestUser> {
  const c = newCreds(tag);
  const client = anonClient();
  const { data, error } = await client.auth.signUp({
    email: c.email, password: c.password, options: { data: { full_name: c.fullName, purpose } },
  });
  if (error || !data.user) throw new Error(`signup failed: ${error?.message}`);
  return { ...c, id: data.user.id, client };
}

export async function seedTool(u: TestUser, overrides: Record<string, unknown> = {}) {
  const { data: cats } = await u.client.from('categories').select('id,name');
  const tool = {
    user_id: u.id,
    name: `Tool ${crypto.randomBytes(3).toString('hex')}`,
    link: 'https://example.com/tool',
    description: 'seeded by audit',
    tags: ['seed'],
    category_id: cats?.find((c) => c.name === 'Design')?.id ?? null,
    ...overrides,
  };
  const { data, error } = await u.client.from('tools').insert(tool).select().single();
  if (error) throw new Error(`seed failed: ${error.message}`);
  return data as { id: string; name: string };
}

export async function loginUI(page: Page, u: { email: string; password: string }) {
  await page.goto('/auth');
  await page.locator('#login-email').fill(u.email);
  await page.locator('#login-password').fill(u.password);
  await page.getByRole('button', { name: 'Login', exact: true }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'ToolKit Pro' })).toBeVisible();
}

/** The card for a tool, found by its visible name. */
export function card(page: Page, name: string) {
  return page.locator('.group').filter({ has: page.locator(`span.truncate:text-is("${name}")`) });
}
