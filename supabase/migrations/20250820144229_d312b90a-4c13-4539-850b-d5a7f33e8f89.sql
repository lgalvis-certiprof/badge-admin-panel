
BEGIN;

-- 1) Eliminar triggers duplicados
DROP TRIGGER IF EXISTS update_emissions_count ON public.emissions;
DROP TRIGGER IF EXISTS emissions_status_increment ON public.emissions;

-- 2) Asegurar/definir la función de incremento (solo incrementa al pasar a 'emitted')
CREATE OR REPLACE FUNCTION public.increment_emissions_count()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'emitted'
     AND (
       TG_OP = 'INSERT'
       OR (TG_OP = 'UPDATE' AND (OLD.status IS DISTINCT FROM 'emitted'))
     )
  THEN
    UPDATE public.credentials 
    SET emissions_count = emissions_count + 1
    WHERE id = NEW.credential_id;
  END IF;
  RETURN NEW;
END;
$$;

-- 3) Crear un único trigger canónico
CREATE TRIGGER emissions_status_increment
AFTER INSERT OR UPDATE ON public.emissions
FOR EACH ROW
EXECUTE FUNCTION public.increment_emissions_count();

-- 4) Reparar datos históricos: recalcular emissions_count desde emissions
--    Respetamos el límite total usando LEAST para no violar el constraint.
WITH counts AS (
  SELECT credential_id, COUNT(*)::int AS cnt
  FROM public.emissions
  WHERE status = 'emitted'
  GROUP BY credential_id
)
UPDATE public.credentials c
SET emissions_count = LEAST(COALESCE(counts.cnt, 0), c.total_limit)
FROM counts
WHERE c.id = counts.credential_id;

-- Para credenciales sin emisiones 'emitted', asegurar 0
UPDATE public.credentials c
SET emissions_count = 0
WHERE NOT EXISTS (
  SELECT 1 FROM public.emissions e
  WHERE e.credential_id = c.id AND e.status = 'emitted'
)
AND c.emissions_count <> 0;

COMMIT;
