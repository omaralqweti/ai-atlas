import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
test('recent verification applies only to the account holder and protects admins',async()=>{
  const db=new PGlite(),id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
  try{
    await db.exec(`create role anon;create role authenticated;create schema auth;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create table public.tools(id text primary key);
      create table public.admins(user_id uuid primary key references auth.users);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql as $$select current_setting('test.jwt')::jsonb$$;`);
    for(const name of ['community','account','account'])await db.exec(await readFile(new URL('../db/'+name+'.sql',import.meta.url),'utf8'));
    await db.query('insert into auth.users values ($1,now()),($2,now())',[id,other]);
    await db.query('insert into public.admins values($1)',[other]);
    await db.query("select set_config('test.uid',$1,false)",[id]);
    await db.query("select set_config('test.jwt',$1,false)",[JSON.stringify({amr:[{method:'password',timestamp:1}]})]);
    await db.exec('set role authenticated');
    await db.query("select atlas_state_write('favorites',$1,0)",[JSON.stringify({atlasFavorites:'[]'})]);
    await assert.rejects(db.exec('select atlas_close_own_account()'),/fresh_password_required/);
    await db.query("select set_config('test.jwt',$1,false)",[JSON.stringify({amr:[{method:'password',timestamp:Math.floor(Date.now()/1000)}]})]);
    await db.query("select set_config('test.uid',$1,false)",[other]);
    await assert.rejects(db.exec('select atlas_close_own_account()'),/admin_account/);
    await db.query("select set_config('test.uid',$1,false)",[id]);
    await db.exec('select atlas_close_own_account(); reset role');
    assert.deepEqual((await db.query('select id from auth.users')).rows,[{id:other}]);
    assert.equal((await db.query('select count(*)::int as n from atlas_private.items')).rows[0].n,0);
    await db.exec('set role anon');
    await assert.rejects(db.exec('select atlas_close_own_account()'),/permission denied/);
  }finally{await db.close();}
});
