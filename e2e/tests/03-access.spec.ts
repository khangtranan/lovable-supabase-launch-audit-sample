import { test, expect } from '@playwright/test';
import { createUser, seedTool, anonClient } from './helpers';

// Data-access checks straight against the API the browser uses (anon key + user session).
test.describe('Access control (RLS) — verified, not just scanned', () => {
  test('T13 user B cannot read, change or delete user A\'s tools; anonymous sees nothing', async () => {
    const a = await createUser('ownerA');
    const b = await createUser('otherB');
    const t = await seedTool(a, { name: 'A private tool' });

    const { data: readByB } = await b.client.from('tools').select('*').eq('id', t.id);
    expect(readByB).toEqual([]);

    const { data: updByB } = await b.client.from('tools').update({ name: 'pwned' }).eq('id', t.id).select();
    expect(updByB).toEqual([]);

    const { data: delByB } = await b.client.from('tools').delete().eq('id', t.id).select();
    expect(delByB).toEqual([]);

    const { data: readByAnon } = await anonClient().from('tools').select('*');
    expect(readByAnon ?? []).toEqual([]);

    const { data: still } = await a.client.from('tools').select('name').eq('id', t.id).single();
    expect(still?.name).toBe('A private tool');
  });

  test('T14 user B cannot create a tool owned by user A', async () => {
    const a = await createUser('ownerA2');
    const b = await createUser('otherB2');
    const { error } = await b.client.from('tools').insert({ user_id: a.id, name: 'forged', link: 'https://x.test' });
    expect(error).not.toBeNull();
  });
});
