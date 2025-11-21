-- Fix infinite recursion in RLS policies by creating a security definer function
-- and restructuring the policies

-- First, drop all existing policies that cause recursion
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can insert credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can update credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can delete credentials" ON public.credentials;
DROP POLICY IF EXISTS "Admins can view all emissions" ON public.emissions;

-- Create a security definer function to check admin role without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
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

-- Create new non-recursive policies for profiles
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (public.is_admin());

CREATE POLICY "Admins can update all profiles" 
ON public.profiles 
FOR UPDATE 
USING (public.is_admin());

-- Create new policies for credentials
CREATE POLICY "Users can view their assigned credentials" 
ON public.credentials 
FOR SELECT 
USING (auth.uid() = assigned_user_id);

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

-- Create new policies for emissions
CREATE POLICY "Users can view their own emissions" 
ON public.emissions 
FOR SELECT 
USING (auth.uid() = issuer_user_id);

CREATE POLICY "Users can insert their own emissions" 
ON public.emissions 
FOR INSERT 
WITH CHECK (auth.uid() = issuer_user_id);

CREATE POLICY "Admins can view all emissions" 
ON public.emissions 
FOR SELECT 
USING (public.is_admin());