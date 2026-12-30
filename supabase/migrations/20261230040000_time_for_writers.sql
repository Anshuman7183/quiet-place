-- For a year with many writers this reads most of the catalogue. After a quiet hour that
-- can take longer than the 3 seconds that a visitor has. A search has 8 seconds too.
alter function public.writers_alive set statement_timeout = '8s';
