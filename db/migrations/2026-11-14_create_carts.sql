-- ============================================================================
-- Carrito guardado por cuenta (public.carts) — 2026-11-14
-- ============================================================================
-- PROBLEMA
--  El carrito vivía solo en el navegador (localStorage): lo que una persona
--  agregaba en el celular no aparecía en la computadora, aunque usara la misma cuenta.
--
-- FIX
--  Una fila por cuenta con las líneas del carrito: [{ productId, quantity, unitVariants }].
--  No guarda precios ni nombres: el front los lee siempre frescos del catálogo y el
--  checkout los vuelve a validar en el servidor.
--
-- SEGURIDAD
--  RLS habilitada, SIN policies y SIN grants para anon/authenticated: solo la API del
--  backend (que conecta como `postgres`) lee y escribe, siempre filtrando por el usuario
--  del token. Al borrar la cuenta se borra su carrito (ON DELETE CASCADE).
--
-- ORDEN DE DEPLOY
--  Aplicar este script ANTES de desplegar el backend. Si falta la tabla, GET/PUT /api/cart
--  responden 500 y el front sigue usando el carrito local (no rompe la compra).
--
-- CÓMO APLICAR
--  Supabase -> SQL Editor -> pegar y ejecutar. Es idempotente y transaccional.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.carts (
  "user_id" uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  "items" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.carts DROP CONSTRAINT IF EXISTS carts_items_shape;
ALTER TABLE public.carts ADD CONSTRAINT carts_items_shape
  CHECK (
    jsonb_typeof(items) = 'array'
    AND jsonb_array_length(items) <= 50
    AND octet_length(items::text) <= 262144
  );

ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.carts FROM anon, authenticated;

COMMIT;
