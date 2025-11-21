-- Promote current user to admin if there is no admin yet
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
    UPDATE public.profiles 
    SET role = 'admin'
    WHERE user_id = 'c1116df7-aea2-4dec-9357-df88c0c4d4b8';
  END IF;
END $$;