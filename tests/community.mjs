// Run with Node 22+ after npm install --no-save --package-lock=false @electric-sql/pglite@0.6.1.
// NODE_PATH can point to an existing test-only installation.
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const { PGlite } = createRequire(import.meta.url)('@electric-sql/pglite');
const migration = await readFile(new URL('../db/community.sql', import.meta.url), 'utf8');

test('community migration with Postgres permissions and Supabase-style auth claims', async t => {
  const db = await PGlite.create();
  t.after(() => db.close());
  const uid = { first:randomUUID(), second:randomUUID(), unconfirmed:randomUUID(), admin:randomUUID() };
  const value = async (sql, params = []) => (await db.query(sql, params)).rows[0].v;
  const signin = async id => {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
    await db.exec(id ? 'set role authenticated' : 'set role anon');
  };
  const read = () => value('select public.atlas_state_read() v');
  const save = (slot, contents, rev = 0) => value('select public.atlas_state_write($1,$2::jsonb,$3::bigint) v',
    [slot, JSON.stringify(contents), rev]);
  const submitReview = (stars = 4, body = 'Fixture for the in-memory database only.', tool = 'atlas-test-tool') =>
    value('select public.atlas_review_save($1,$2,3,4,null,$3) v',[tool,stars,body]);
  const reviews = () => value("select public.atlas_reviews('atlas-test-tool') v");
  const contributions = () => value('select public.atlas_my_contributions() v');
  const request = title => value("select public.atlas_request('feature',$1,'','Local database fixture') v",[title]);
  const moderate = (queue,id,status) => value('select public.atlas_moderate($1,$2,$3) v',[queue,id,status]);
  const sandboxError = expected => error => error.code === expected || error.message.includes(expected);

  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table public.tools(id text primary key);
    create table public.admins(user_id uuid primary key references auth.users);
    insert into public.tools values ('atlas-test-tool');
    alter table public.tools enable row level security;
    alter table public.admins enable row level security;
    create policy read_catalog on public.tools for select to anon, authenticated using (true);
    create policy read_own_role on public.admins for select to authenticated using (user_id=auth.uid());
  `);
  await db.query('insert into auth.users values ($1,now()),($2,now()),($3,null),($4,now())',Object.values(uid));
  await db.query('insert into public.admins values ($1)',[uid.admin]);
  await db.exec(migration);

  await t.test('reapplying preserves existing users, tools and admin membership; every private table has RLS', async () => {
    await signin(uid.first);
    assert.equal(Number(await save('favorites',{atlasFavorites:'[]'})),1);
    await db.exec('reset role');
    await db.exec(migration);
    assert.equal(Number(await value('select count(*) v from auth.users')),4);
    assert.equal(await value('select id v from public.tools'),'atlas-test-tool');
    assert.equal(await value('select user_id v from public.admins'),uid.admin);
    const rows = (await db.query(`select c.relname,c.relrowsecurity from pg_class c
      join pg_namespace n on n.oid=c.relnamespace where n.nspname='atlas_private' and c.relkind='r'`)).rows;
    for (const name of ['items','reviews','requests','votes','quotas','metrics']) {
      assert.ok(rows.some(row => row.relname === name));
    }
    assert.ok(rows.every(row => row.relrowsecurity));
    await signin(uid.first);
    assert.equal((await read()).favorites.revision,1);
  });

  await t.test('private RPCs, underlying tables and quota helper reject public callers', async () => {
    await signin(null);
    assert.equal((await reviews()).count,0);
    assert.deepEqual(await value("select public.atlas_votes('summaries-ar-1') v"),{});
    await assert.rejects(read, sandboxError('42501'));
    await assert.rejects(() => save('favorites',{}), sandboxError('42501'));
    await assert.rejects(() => value('select public.atlas_moderation() v'), sandboxError('42501'));
    await signin(uid.first);
    await assert.rejects(() => db.query('select * from atlas_private.items'), sandboxError('42501'));
    await assert.rejects(() => value("select atlas_private.limit_write('sync',1000) v"), sandboxError('42501'));
  });

  await t.test('two accounts can use the same slot without seeing each other or silently overriding stale data', async () => {
    await signin(uid.first);
    const data = {atlasFavorites:'["atlas-test-tool"]'};
    assert.equal(Number(await save('favorites',data,1)),2);
    await assert.rejects(() => save('favorites',{atlasFavorites:'[]'},1), sandboxError('version_conflict'));
    assert.deepEqual((await read()).favorites,{value:data,revision:2});
    await signin(uid.second);
    assert.deepEqual(await read(),{});
    assert.equal(Number(await save('favorites',{atlasFavorites:'[]'})),1);
    await assert.rejects(() => save('favorites',data,2), sandboxError('version_conflict'));
    await assert.rejects(() => save('invalid-slot',{}), sandboxError('23514'));
    await assert.rejects(() => save('prompts',{body:'x'.repeat(50000)}), sandboxError('23514'));
    await signin(uid.first);
    assert.deepEqual((await read()).favorites,{value:data,revision:2});
    await signin(uid.unconfirmed);
    await assert.rejects(() => save('prompts',{}), sandboxError('confirmed_account_required'));
  });

  await t.test('verified reviews stay pending until a moderator acts; published data omits the owner', async () => {
    await signin(uid.first);
    await assert.rejects(() => submitReview(6), sandboxError('23514'));
    await assert.rejects(() => submitReview(4,'A valid local test comment','missing-tool'), sandboxError('unknown_tool'));
    await submitReview();
    const [review] = (await contributions()).reviews;
    assert.equal(review.status,'pending');
    assert.equal((await reviews()).count,0);
    await assert.rejects(() => moderate('reviews',review.id,'approved'), sandboxError('admin_required'));
    await signin(uid.second);
    assert.deepEqual((await contributions()).reviews,[]);
    await signin(uid.admin);
    const queue = await value('select public.atlas_moderation() v');
    assert.equal(queue.reviews.length,1);
    await moderate('reviews',review.id,'approved');
    await assert.rejects(() => moderate('reviews',review.id,'approved'), sandboxError('already_reviewed'));
    await signin(null);
    const publicReviews = await reviews();
    assert.equal(publicReviews.average,4);
    assert.equal(publicReviews.count,1);
    assert.equal(publicReviews.latest.length,1);
    assert.ok(!('owner' in publicReviews.latest[0]));
    assert.ok(!JSON.stringify(publicReviews).includes(uid.first));
    await signin(uid.first);
    await submitReview(5,'This edited review must go back to the moderation queue.');
    const revised = (await contributions()).reviews;
    assert.equal(revised.length,1); assert.equal(revised[0].id,review.id);
    assert.equal(revised[0].status,'pending'); assert.equal((await reviews()).count,0);
  });

  await t.test('suggestions validate HTTPS, reject duplicates and stop at five accepted requests per account per hour', async () => {
    await signin(uid.first);
    await assert.rejects(() => value("select public.atlas_request('tool','A tool','ftp://invalid.test','Local database fixture') v"),sandboxError('23514'));
    await request('One feature');
    await assert.rejects(() => request('One feature'),sandboxError('23505'));
    for (let i=2;i<=5;i++) await request('Feature '+i);
    await assert.rejects(() => request('Sixth feature'),sandboxError('hourly_limit'));
    await signin(uid.second);
    assert.equal((await contributions()).requests.length,0);
    await request('One feature');
    await signin(uid.admin);
    const queue = await value('select public.atlas_moderation() v');
    assert.equal(queue.requests.length,6);
    await moderate('requests',queue.requests[0].id,'rejected');
    assert.equal((await value('select public.atlas_moderation() v')).requests.length,5);
  });

  await t.test('duel ballots replace an earlier choice and publish aggregates only', async () => {
    const vote = choice => value("select public.atlas_vote('summaries-ar-1',$1) v",[choice]);
    await signin(uid.first); await vote('position'); await vote('frequency');
    await assert.rejects(() => vote('something else'),sandboxError('23514'));
    await signin(uid.second); await vote('tie');
    await signin(null);
    assert.deepEqual(await value("select public.atlas_votes('summaries-ar-1') v"),{tie:1,frequency:1});
  });

  await t.test('analytics accepts predefined counters, caps traffic and restricts reporting to admins', async () => {
    await signin(uid.second);
    await assert.rejects(() => value("select public.atlas_metric('raw search text') v"),sandboxError('unknown_event'));
    for (let i=0;i<16;i++) await value("select public.atlas_metric('visit') v");
    await assert.rejects(() => value("select public.atlas_metric('visit') v"),sandboxError('hourly_limit'));
    await assert.rejects(() => value('select public.atlas_moderation() v'),sandboxError('admin_required'));
    await signin(uid.admin);
    const queue = await value('select public.atlas_moderation() v');
    assert.equal(queue.metrics.visit,16);
    assert.ok(queue.db_bytes>0);
  });
});
