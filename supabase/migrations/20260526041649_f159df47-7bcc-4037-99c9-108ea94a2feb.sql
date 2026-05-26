
-- 1) Restrict profiles SELECT and add safe public view
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Public-safe view (no email, no PRN, no id_card_url)
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT id, full_name, avatar_url, points, id_verified, created_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- Allow anyone to read public_profiles by going through the view; the underlying
-- profiles table still enforces RLS. To make the view itself usable broadly,
-- we add a permissive SELECT policy gated to the limited columns by exposing
-- through this view only. Since security_invoker=true enforces RLS of caller,
-- we add a public-read policy that covers ONLY when querying via the view is
-- not possible directly. Instead, we use a SECURITY DEFINER function for safe
-- read of all profiles minimal fields:

CREATE OR REPLACE FUNCTION public.get_public_profiles()
RETURNS TABLE (id uuid, full_name text, avatar_url text, points integer, id_verified text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, full_name, avatar_url, points, id_verified FROM public.profiles;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_profiles() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_profile(p_user_id uuid)
RETURNS TABLE (id uuid, full_name text, avatar_url text, points integer, id_verified text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, full_name, avatar_url, points, id_verified FROM public.profiles WHERE id = p_user_id;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_profile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profile(uuid) TO anon, authenticated;

-- 2) Restrict user_roles SELECT to own row + admin
DROP POLICY IF EXISTS "User roles are viewable by everyone" ON public.user_roles;

CREATE POLICY "Users can view their own role"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 3) Restrict notifications INSERT
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;

CREATE POLICY "Users can insert own notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);
-- Note: existing SECURITY DEFINER triggers (notify_answer_verified) bypass RLS,
-- so cross-user system notifications continue to function.

-- 4) Redemptions: remove public update policy
DROP POLICY IF EXISTS "Anyone can update redemption status by QR" ON public.redemptions;

CREATE POLICY "Admins can update any redemption"
  ON public.redemptions FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 5) Storage: restrict notes bucket INSERT to user folder
DROP POLICY IF EXISTS "Authenticated users can upload notes" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload notes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can upload notes" ON storage.objects;

CREATE POLICY "Users can upload notes to own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'notes'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 6) Lock down SECURITY DEFINER function execution
DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef = true
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon, authenticated',
                   fn.nspname, fn.proname, fn.args);
  END LOOP;
END $$;

-- Re-grant only the functions clients legitimately call
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_streak(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_user_points(uuid, integer, text) TO authenticated;
