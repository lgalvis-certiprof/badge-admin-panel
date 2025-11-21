-- Fix RLS recursion and ensure profiles are created on signup

-- 1) Create a SECURITY DEFINER helper to check admin role (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.user_id = $1
      AND profiles.role = 'admin'
  );
$$;

-- 2) Recreate admin policies using the helper (drop first to avoid duplicates)
-- PROFILES
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_admin());
CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
USING (public.is_admin());

-- CREDENTIALS
DROP POLICY IF EXISTS "Admins can view all credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can insert credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can update credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can delete credentials" ON public.credentials;
CREATE POLICY "Admins can view all credentials"
ON public.credentials
FOR SELECT
USING (public.is_admin());
CREATE POLICY "Admins can insert credentials"
ON public.credentials
FOR INSERT
WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update credentials"
ON public.credentials
FOR UPDATE
USING (public.is_admin());
CREATE POLICY "Admins can delete credentials"
ON public.credentials
FOR DELETE
USING (public.is_admin());

-- EMISSIONS
DROP POLICY IF EXISTS "Admins can view all emissions" ON public.emissions;
CREATE POLICY "Admins can view all emissions"
ON public.emissions
FOR SELECT
USING (public.is_admin());

-- 3) Ensure profiles are automatically created on new signups
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();