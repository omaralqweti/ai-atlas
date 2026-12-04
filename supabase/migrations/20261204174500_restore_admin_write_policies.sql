BEGIN;

CREATE SCHEMA IF NOT EXISTS atlas_private;
REVOKE ALL ON SCHEMA atlas_private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION atlas_private.is_tool_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION atlas_private.is_tool_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION atlas_private.is_tool_admin() TO authenticated;

ALTER POLICY "Admins can insert tools" ON public.tools
  WITH CHECK ((SELECT atlas_private.is_tool_admin()));
ALTER POLICY "Admins can update tools" ON public.tools
  USING ((SELECT atlas_private.is_tool_admin()))
  WITH CHECK ((SELECT atlas_private.is_tool_admin()));
ALTER POLICY "Admins can delete tools" ON public.tools
  USING ((SELECT atlas_private.is_tool_admin()));

COMMIT;
