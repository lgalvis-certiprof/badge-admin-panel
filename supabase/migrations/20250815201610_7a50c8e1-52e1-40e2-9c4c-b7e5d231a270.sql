-- Add expiration date column to credentials table
ALTER TABLE public.credentials 
ADD COLUMN expire_at TIMESTAMP WITH TIME ZONE;

-- Add index for expire_at for better performance
CREATE INDEX idx_credentials_expire_at ON public.credentials(expire_at);