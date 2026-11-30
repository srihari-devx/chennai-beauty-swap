-- ==============================================================
-- Verified Salon Partner Badge System
-- Adds salon partner status + salon name on profiles & seller_badges,
-- prevents self-escalation via trigger, and provides admin RPC.
-- Run this in Supabase Dashboard -> SQL Editor
-- ==============================================================

-- 1. Add salon partner columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_salon_partner BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS salon_name TEXT DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_salon_name_length'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_salon_name_length
      CHECK (salon_name IS NULL OR char_length(salon_name) <= 120);
  END IF;
END $$;

-- 2. Add salon_name to seller_badges so public listing queries (which can
--    anonymously read seller_badges) display the salon name reliably without
--    exposing private profile rows to unauthenticated visitors.
ALTER TABLE public.seller_badges
  ADD COLUMN IF NOT EXISTS salon_name TEXT DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'seller_badges_salon_name_length'
  ) THEN
    ALTER TABLE public.seller_badges
      ADD CONSTRAINT seller_badges_salon_name_length
      CHECK (salon_name IS NULL OR char_length(salon_name) <= 120);
  END IF;
END $$;

-- 3. Prevent non-admin users from modifying salon partner fields on their own profile
CREATE OR REPLACE FUNCTION public.protect_salon_partner_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    NEW.is_salon_partner IS DISTINCT FROM OLD.is_salon_partner
    OR NEW.salon_name IS DISTINCT FROM OLD.salon_name
  ) THEN
    -- Allow service role / SQL migrations (auth.uid() IS NULL) and admins
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      RAISE EXCEPTION 'Unauthorized: Only admins can modify Verified Salon Partner status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_protect_salon_partner_fields ON public.profiles;
CREATE TRIGGER trigger_protect_salon_partner_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_salon_partner_profile_fields();

-- Also guard INSERT so a new user cannot insert with is_salon_partner = true
CREATE OR REPLACE FUNCTION public.protect_salon_partner_profile_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.is_salon_partner = true OR NEW.salon_name IS NOT NULL) THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      NEW.is_salon_partner := false;
      NEW.salon_name := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_protect_salon_partner_insert ON public.profiles;
CREATE TRIGGER trigger_protect_salon_partner_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_salon_partner_profile_insert();

-- 4. Atomic admin RPC to grant, update, or revoke Verified Salon Partner status
CREATE OR REPLACE FUNCTION public.admin_set_salon_partner(
  target_user_id UUID,
  p_is_partner BOOLEAN,
  p_salon_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_name TEXT;
BEGIN
  -- Strictly enforce admin role
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can manage Verified Salon Partners.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = target_user_id) THEN
    RAISE EXCEPTION 'User profile not found.';
  END IF;

  IF p_is_partner THEN
    v_clean_name := NULLIF(TRIM(COALESCE(p_salon_name, '')), '');
    IF v_clean_name IS NULL THEN
      RAISE EXCEPTION 'Salon name is required when granting Verified Salon Partner status.';
    END IF;
    IF char_length(v_clean_name) > 120 THEN
      RAISE EXCEPTION 'Salon name must be 120 characters or fewer.';
    END IF;

    UPDATE public.profiles
    SET is_salon_partner = true,
        salon_name = v_clean_name,
        updated_at = NOW()
    WHERE user_id = target_user_id;

    INSERT INTO public.seller_badges (user_id, badge_type, salon_name, earned_at)
    VALUES (target_user_id, 'salon_partner', v_clean_name, NOW())
    ON CONFLICT (user_id, badge_type)
    DO UPDATE SET salon_name = EXCLUDED.salon_name, earned_at = NOW();

    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'admin_audit_log') THEN
      INSERT INTO public.admin_audit_log (admin_id, action, target_user_id, details)
      VALUES (
        auth.uid(),
        'grant_salon_partner',
        target_user_id,
        jsonb_build_object('salon_name', v_clean_name, 'timestamp', NOW())
      );
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'is_salon_partner', true,
      'salon_name', v_clean_name
    );
  ELSE
    UPDATE public.profiles
    SET is_salon_partner = false,
        salon_name = NULL,
        updated_at = NOW()
    WHERE user_id = target_user_id;

    DELETE FROM public.seller_badges
    WHERE user_id = target_user_id
      AND badge_type = 'salon_partner';

    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'admin_audit_log') THEN
      INSERT INTO public.admin_audit_log (admin_id, action, target_user_id, details)
      VALUES (
        auth.uid(),
        'revoke_salon_partner',
        target_user_id,
        jsonb_build_object('timestamp', NOW())
      );
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'is_salon_partner', false,
      'salon_name', NULL
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_salon_partner(UUID, BOOLEAN, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_salon_partner(UUID, BOOLEAN, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_set_salon_partner(UUID, BOOLEAN, TEXT) TO authenticated;
