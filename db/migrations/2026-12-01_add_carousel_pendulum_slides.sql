-- ============================================================================
-- Slides "péndulo" en el carrusel — 2026-12-01
--
-- CONTEXTO
-- El admin puede crear un tercer tipo de slide: una ficha 3D con el logo que
-- se balancea y hace de cortina entre preguntas y respuestas. Se guarda en
-- `carousel_images` igual que los banners: `kind = 'pendulum'`, `url` vacío y
-- toda la configuración (textos, colores, velocidad, logo) en `design` (jsonb).
--
-- FIX
-- Si la columna `kind` tiene un CHECK que solo admite 'image' y 'banner', se
-- reemplaza por uno que también admite 'pendulum'. El nombre del CHECK
-- original no está versionado en el repo, así que se busca por definición.
--
-- SEGURIDAD
-- No cambia RLS ni GRANTs: la escritura sigue siendo solo admin. El front
-- sanea `design` al leerlo (textos con tope de largo, colores hex, logo solo
-- https), así que un JSON adulterado no puede inyectar nada en la página.
--
-- CÓMO APLICAR
--  Supabase → SQL Editor → pegar y ejecutar. Es idempotente y transaccional.
--  Después: NOTIFY pgrst, 'reload schema'; (incluido abajo).
-- ============================================================================

BEGIN;

DO $$
DECLARE
  constraint_row record;
BEGIN
  FOR constraint_row IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'carousel_images'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%kind%'
  LOOP
    EXECUTE format('ALTER TABLE public.carousel_images DROP CONSTRAINT %I', constraint_row.conname);
  END LOOP;
END $$;

ALTER TABLE public.carousel_images
  ADD CONSTRAINT carousel_images_kind_check
  CHECK (kind IN ('image', 'banner', 'pendulum'));

COMMIT;

NOTIFY pgrst, 'reload schema';
