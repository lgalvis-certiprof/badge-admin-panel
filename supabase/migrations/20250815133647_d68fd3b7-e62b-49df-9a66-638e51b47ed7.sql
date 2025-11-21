-- Fix security definer functions by setting proper search_path

-- Fix the increment_emissions_count function
CREATE OR REPLACE FUNCTION public.increment_emissions_count()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'emitted' AND (OLD.status IS NULL OR OLD.status != 'emitted') THEN
    UPDATE public.credentials 
    SET emissions_count = emissions_count + 1
    WHERE id = NEW.credential_id;
  END IF;
  RETURN NEW;
END;
$$;

-- Fix the update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;