'use strict';

// Isolated PostgreSQL (WASM). This test accepts no database URL or credentials.
const { PGlite } = require('@electric-sql/pglite');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

test('catalog and owner permissions after applying the repository migrations', async context => {
  const db = new PGlite();
  const owner = '00000000-0000-4000-8000-000000000001';
  const member = '00000000-0000-4000-8000-000000000002';
  const insert = "INSERT INTO public.tools (id,name,url,category,category_ar,focus) VALUES ('fixture-tool','Fixture','https://example.org','Data','البيانات','Test')";
  const permissionDenied = {code:'42501'};
  try {
    // Reproduce only the Supabase auth objects referenced by the migrations.
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
        $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    `);
    const migrations = path.resolve(__dirname, '../../supabase/migrations');
    for (const name of (await fs.readdir(migrations)).filter(file => file.endsWith('.sql')).sort()) {
      await db.exec(await fs.readFile(path.join(migrations, name), 'utf8'));
    }
    await db.query('INSERT INTO auth.users VALUES ($1), ($2)', [owner, member]);
    await db.query('INSERT INTO public.admins (user_id) VALUES ($1)', [owner]);
    async function signIn(id) {
      await db.exec('RESET ROLE');
      await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [id || '']);
      await db.exec(id ? 'SET ROLE authenticated' : 'SET ROLE anon');
    }
    await context.test('public catalog is readable anonymously, owner roster and writes are restricted', async () => {
      await signIn(null);
      assert.ok((await db.query('SELECT id FROM public.tools LIMIT 1')).rows.length);
      await assert.rejects(db.query('SELECT user_id FROM public.admins'), permissionDenied);
      await assert.rejects(db.exec(insert), permissionDenied);
    });
    await context.test('owner can create an entry and see their own owner record', async () => {
      await signIn(owner);
      assert.deepEqual((await db.query('SELECT user_id FROM public.admins')).rows, [{user_id:owner}]);
      await db.exec(insert);
    });
    await context.test('ordinary member can read but cannot modify the owner fixture', async () => {
      await signIn(member);
      assert.equal((await db.query('SELECT * FROM public.admins')).rows.length, 0);
      assert.equal((await db.query("SELECT id FROM public.tools WHERE id='fixture-tool'")).rows.length, 1);
      await assert.rejects(db.exec(insert.replace('fixture-tool','another-fixture')), permissionDenied);
      assert.equal((await db.query("UPDATE public.tools SET name='Changed' WHERE id='fixture-tool' RETURNING id")).rows.length, 0);
      assert.equal((await db.query("DELETE FROM public.tools WHERE id='fixture-tool' RETURNING id")).rows.length, 0);
    });
    await context.test('owner can update and remove the fixture after the member session', async () => {
      await signIn(owner);
      assert.deepEqual((await db.query("UPDATE public.tools SET name='Reviewed' WHERE id='fixture-tool' AND name='Fixture' RETURNING name")).rows, [{name:'Reviewed'}]);
      assert.equal((await db.query("DELETE FROM public.tools WHERE id='fixture-tool' RETURNING id")).rows.length, 1);
    });
  } finally {
    await db.close();
  }
});
