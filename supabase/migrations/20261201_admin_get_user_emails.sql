-- ==============================================================
-- RPC to get user emails for the Admin Dashboard
-- Security: Restricted strictly to authenticated admins (SECURITY DEFINER)
-- Run this in Supabase Dashboard -> SQL Editor
-- ==============================================================

CREATE OR REPLACE FUNCTION public.admin_get_user_emails()
RETURNS TABLE(user_id UUID, email TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Strictly enforce admin role
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'::app_role
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can view user emails.';
  END IF;

  RETURN QUERY
  SELECT au.id AS user_id, au.email::TEXT AS email
  FROM auth.users au;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_user_emails() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_get_user_emails() FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_get_user_emails() TO authenticated;
