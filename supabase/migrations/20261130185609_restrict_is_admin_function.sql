/*
# Restrict is_admin() function access

The is_admin() function is a SECURITY DEFINER helper used internally by RLS
policies on the tools table. It should NOT be callable directly via the REST API
by any role — only the RLS policy evaluation (which runs as the table owner)
needs to call it.

## Changes
- REVOKE EXECUTE FROM authenticated (was previously granted).
- The function is still usable by RLS policies because policy evaluation
  runs with the privileges of the table owner (postgres), not the calling role.
*/

REVOKE EXECUTE ON FUNCTION is_admin() FROM authenticated;
