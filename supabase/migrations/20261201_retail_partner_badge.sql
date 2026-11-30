-- ==============================================================
-- Verified Retail Partner Badge & Units Available System
-- Adds retail partner status + store name on profiles & seller_badges,
-- prevents self-escalation via trigger, adds admin_set_retail_partner RPC,
-- and adds units_available to products for retail stock listings.
-- Run this in Supabase Dashboard -> SQL Editor
-- ==============================================================

-- 1. Add retail partner columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_retail_partner BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS retail_store_name TEXT DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_retail_store_name_length'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_retail_store_name_length
      CHECK (retail_store_name IS NULL OR char_length(retail_store_name) <= 120);
  END IF;
END $$;

-- 2. Add store_name to seller_badges so public listing queries (which can
--    anonymously read seller_badges) display the retail store name reliably
--    without exposing private profile rows to unauthenticated visitors.
ALTER TABLE public.seller_badges
  ADD COLUMN IF NOT EXISTS store_name TEXT DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'seller_badges_store_name_length'
  ) THEN
    ALTER TABLE public.seller_badges
      ADD CONSTRAINT seller_badges_store_name_length
      CHECK (store_name IS NULL OR char_length(store_name) <= 120);
  END IF;
END $$;

-- 3. Add units_available column to products for retail stock listings
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS units_available INTEGER DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_units_available_range'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_units_available_range
      CHECK (units_available IS NULL OR (units_available >= 1 AND units_available <= 10000));
  END IF;
END $$;

-- 4. Prevent non-admin users from modifying retail partner fields on their own profile
CREATE OR REPLACE FUNCTION public.protect_retail_partner_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    NEW.is_retail_partner IS DISTINCT FROM OLD.is_retail_partner
    OR NEW.retail_store_name IS DISTINCT FROM OLD.retail_store_name
  ) THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      RAISE EXCEPTION 'Unauthorized: Only admins can modify Verified Retail Partner status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_protect_retail_partner_fields ON public.profiles;
CREATE TRIGGER trigger_protect_retail_partner_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_retail_partner_profile_fields();

CREATE OR REPLACE FUNCTION public.protect_retail_partner_profile_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.is_retail_partner = true OR NEW.retail_store_name IS NOT NULL) THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
      NEW.is_retail_partner := false;
      NEW.retail_store_name := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_protect_retail_partner_insert ON public.profiles;
CREATE TRIGGER trigger_protect_retail_partner_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_retail_partner_profile_insert();

-- 5. Atomic admin RPC to grant, update, or revoke Verified Retail Partner status
CREATE OR REPLACE FUNCTION public.admin_set_retail_partner(
  target_user_id UUID,
  p_is_partner BOOLEAN,
  p_store_name TEXT DEFAULT NULL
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
    RAISE EXCEPTION 'Unauthorized: Only admins can manage Verified Retail Partners.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = target_user_id) THEN
    RAISE EXCEPTION 'User profile not found.';
  END IF;

  IF p_is_partner THEN
    v_clean_name := NULLIF(TRIM(COALESCE(p_store_name, '')), '');
    IF v_clean_name IS NULL THEN
      RAISE EXCEPTION 'Store name is required when granting Verified Retail Partner status.';
    END IF;
    IF char_length(v_clean_name) > 120 THEN
      RAISE EXCEPTION 'Store name must be 120 characters or fewer.';
    END IF;

    UPDATE public.profiles
    SET is_retail_partner = true,
        retail_store_name = v_clean_name,
        updated_at = NOW()
    WHERE user_id = target_user_id;

    INSERT INTO public.seller_badges (user_id, badge_type, store_name, earned_at)
    VALUES (target_user_id, 'retail_partner', v_clean_name, NOW())
    ON CONFLICT (user_id, badge_type)
    DO UPDATE SET store_name = EXCLUDED.store_name, earned_at = NOW();

    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'admin_audit_log') THEN
      INSERT INTO public.admin_audit_log (admin_id, action, target_user_id, details)
      VALUES (
        auth.uid(),
        'grant_retail_partner',
        target_user_id,
        jsonb_build_object('store_name', v_clean_name, 'timestamp', NOW())
      );
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'is_retail_partner', true,
      'store_name', v_clean_name
    );
  ELSE
    UPDATE public.profiles
    SET is_retail_partner = false,
        retail_store_name = NULL,
        updated_at = NOW()
    WHERE user_id = target_user_id;

    DELETE FROM public.seller_badges
    WHERE user_id = target_user_id
      AND badge_type = 'retail_partner';

    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'admin_audit_log') THEN
      INSERT INTO public.admin_audit_log (admin_id, action, target_user_id, details)
      VALUES (
        auth.uid(),
        'revoke_retail_partner',
        target_user_id,
        jsonb_build_object('timestamp', NOW())
      );
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'is_retail_partner', false,
      'store_name', NULL
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_retail_partner(UUID, BOOLEAN, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_retail_partner(UUID, BOOLEAN, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_set_retail_partner(UUID, BOOLEAN, TEXT) TO authenticated;
