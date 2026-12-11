
BEGIN;

CREATE TABLE IF NOT EXISTS public.system_health (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.system_health (id, status)
VALUES (1, 'healthy')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.system_health
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.system_health
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.system_health
TO service_role;

COMMIT;

SELECT * FROM public.system_health;
