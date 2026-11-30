/*
# Create tools and admins tables for AI Atlas

## Purpose
Creates the two tables the AI Atlas frontend expects:
- `tools`: stores the AI tool directory entries.
- `admins`: stores which authenticated users have admin privileges.

## New Tables

### tools
- `id` (text, primary key) — slug identifier like "chatgpt"
- `name` (text, not null) — display name
- `url` (text, not null) — official HTTPS website URL
- `category` (text, not null) — English category key
- `category_ar` (text, not null) — Arabic category label
- `focus` (text, not null) — English focus tag
- `description_ar` (text) — Arabic description
- `pricing` (text) — pricing info or "unknown"
- `created_at` (timestamptz, default now())

### admins
- `user_id` (uuid, primary key) — references auth.users(id) ON DELETE CASCADE
- `created_at` (timestamptz, default now())

## Security

### admins table
- RLS enabled.
- A user can read ONLY their own admin row.
- No INSERT/UPDATE/DELETE through the Data API — admin management via dashboard only.
- Grants: SELECT to authenticated only.

### is_admin() function (created after admins table)
- SECURITY DEFINER, bypasses RLS when reading the admins table.
- REVOKE EXECUTE from PUBLIC and anon; GRANT EXECUTE to authenticated.
- Returns boolean: whether the current user's uid exists in the admins table.

### tools table
- RLS enabled.
- Public read access: anyone (anon + authenticated) can SELECT tools.
- Write access: ONLY authenticated admins can INSERT/UPDATE/DELETE (via is_admin()).
- Grants: SELECT to anon+authenticated; INSERT/UPDATE/DELETE to authenticated only.

## Important Notes
1. Idempotent — safe to re-run.
2. is_admin() prevents RLS recursion by reading admins with SECURITY DEFINER.
3. Admin rows must be inserted via the Supabase dashboard SQL Editor.
*/

-- ============================================================
-- admins table (created first so is_admin() can reference it)
-- ============================================================
CREATE TABLE IF NOT EXISTS admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admins TO authenticated;

DROP POLICY IF EXISTS "Users can check own admin status" ON admins;
CREATE POLICY "Users can check own admin status"
  ON admins FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- is_admin() helper function (SECURITY DEFINER to avoid RLS recursion)
-- Created after admins table exists.
-- ============================================================
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admins WHERE admins.user_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;

-- ============================================================
-- tools table
-- ============================================================
CREATE TABLE IF NOT EXISTS tools (
  id text PRIMARY KEY,
  name text NOT NULL,
  url text NOT NULL,
  category text NOT NULL,
  category_ar text NOT NULL,
  focus text NOT NULL,
  description_ar text,
  pricing text DEFAULT 'unknown',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tools ENABLE ROW LEVEL SECURITY;

-- Public read access (the directory is intentionally public)
GRANT SELECT ON tools TO anon, authenticated;

-- Write access for authenticated users (RLS policies enforce admin-only)
GRANT INSERT, UPDATE, DELETE ON tools TO authenticated;

DROP POLICY IF EXISTS "Public can read tools" ON tools;
CREATE POLICY "Public can read tools"
  ON tools FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert tools" ON tools;
CREATE POLICY "Admins can insert tools"
  ON tools FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can update tools" ON tools;
CREATE POLICY "Admins can update tools"
  ON tools FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can delete tools" ON tools;
CREATE POLICY "Admins can delete tools"
  ON tools FOR DELETE
  TO authenticated
  USING (is_admin());
