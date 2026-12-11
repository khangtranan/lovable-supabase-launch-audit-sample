import { test, expect } from '@playwright/test';
import { createUser, loginUI, seedTool, card } from './helpers';

test.describe('Tools (core CRUD)', () => {
  test('T06 Quick Add: new tool appears in the list without reloading', async ({ page }) => {
    const u = await createUser('add');
    await loginUI(page, u);
    const name = `Figma ${Date.now()}`;
    await page.getByRole('button', { name: 'Quick Add Tool' }).first().click();
    await page.locator('#name').fill(name);
    await page.locator('#link').fill('https://figma.com');
    await page.locator('#tags').fill('design, ui');
    await page.getByRole('button', { name: 'Add Tool' }).click();
    await expect(page.getByText('Success!', { exact: true })).toBeVisible();
    // What the user expects: the tool is visible right away.
    await expect(card(page, name).first()).toBeVisible();
  });

  test('T07 added tool is saved (visible after reload, tags kept)', async ({ page }) => {
    const u = await createUser('persist');
    await loginUI(page, u);
    const name = `Notion ${Date.now()}`;
    await page.getByRole('button', { name: 'Quick Add Tool' }).first().click();
    await page.locator('#name').fill(name);
    await page.locator('#link').fill('https://notion.so');
    await page.locator('#tags').fill('docs, wiki');
    await page.getByRole('button', { name: 'Add Tool' }).click();
    await expect(page.getByText('Success!', { exact: true })).toBeVisible();
    await page.reload();
    const c = card(page, name).first();
    await expect(c).toBeVisible();
    await expect(c.getByText('wiki')).toBeVisible();
  });

  test('T08 search filters by name and by tag', async ({ page }) => {
    const u = await createUser('search');
    await seedTool(u, { name: 'Alpha Linter', tags: ['code'] });
    await seedTool(u, { name: 'Beta Palette', tags: ['colour'] });
    await loginUI(page, u);
    const search = page.getByPlaceholder('Search tools...');
    await search.fill('alpha');
    await expect(page.getByText('1 tool', { exact: true })).toBeVisible();
    await search.fill('colour');
    await expect(card(page, 'Beta Palette').first()).toBeVisible();
    await expect(card(page, 'Alpha Linter')).toHaveCount(0);
  });

  test('T09 category filter shows only that category', async ({ page }) => {
    const u = await createUser('cat');
    const { data: cats } = await u.client.from('categories').select('id,name');
    await seedTool(u, { name: 'Cat Design Tool', category_id: cats!.find((c) => c.name === 'Design')!.id });
    await seedTool(u, { name: 'Cat AI Tool', category_id: cats!.find((c) => c.name === 'AI')!.id });
    await loginUI(page, u);
    await page.getByRole('button', { name: 'AI' }).first().click();
    await expect(page.getByRole('heading', { name: 'Filtered Tools' })).toBeVisible();
    await expect(card(page, 'Cat AI Tool').first()).toBeVisible();
    await expect(card(page, 'Cat Design Tool')).toHaveCount(0);
  });

  test('T10 pin: tool moves to "Pinned Tools" right away', async ({ page }) => {
    const u = await createUser('pin');
    const t = await seedTool(u, { name: 'Pin Me' });
    await loginUI(page, u);
    const c = card(page, t.name).last();
    await c.hover();
    await c.locator('button:has(svg.lucide-pin)').click();
    await expect(page.getByText('Success', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pinned Tools' })).toBeVisible();
  });

  test('T11 edit: new name shows on the card after saving', async ({ page }) => {
    const u = await createUser('edit');
    const t = await seedTool(u, { name: 'Old Name' });
    await loginUI(page, u);
    const c = card(page, t.name).last();
    await c.hover();
    await c.locator('button:has(svg.lucide-square-pen), button:has(svg.lucide-edit)').click();
    await page.getByRole('dialog').locator('#name').fill('New Name');
    await page.getByRole('button', { name: 'Update Tool' }).click();
    await expect(page.getByText('Tool updated successfully').first()).toBeVisible();
    await expect(card(page, 'New Name').first()).toBeVisible();
    await expect(card(page, 'Old Name')).toHaveCount(0);
  });

  test('T12 delete: card disappears after confirming', async ({ page }) => {
    const u = await createUser('del');
    const t = await seedTool(u, { name: 'Delete Me' });
    await loginUI(page, u);
    page.on('dialog', (d) => d.accept());
    const c = card(page, t.name).last();
    await c.hover();
    await c.locator('button:has(svg.lucide-trash-2), button:has(svg.lucide-trash2)').click();
    await expect(page.getByText('Deleted', { exact: true })).toBeVisible();
    await expect(card(page, 'Delete Me')).toHaveCount(0);
  });
});
