-- Ensure emissions count increments when status becomes 'emitted'
BEGIN;

DROP TRIGGER IF EXISTS emissions_status_increment ON public.emissions;

CREATE TRIGGER emissions_status_increment
AFTER INSERT OR UPDATE ON public.emissions
FOR EACH ROW
EXECUTE FUNCTION public.increment_emissions_count();

COMMIT;