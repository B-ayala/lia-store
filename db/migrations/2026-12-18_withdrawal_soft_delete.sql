-- ============================================================================
-- Eliminar arrepentimientos desde el panel admin (borrado lógico) — 2026-12-18
-- ============================================================================
-- PEDIDO
--  El admin quiere poder eliminar una solicitud de arrepentimiento (tachito + "¿Estás seguro?")
--  y que deje de verse también en "Mis compras" del cliente.
--
-- POR QUÉ BORRADO LÓGICO Y NO DELETE
--  La solicitud es la constancia del botón de arrepentimiento (Res. 424/2020). Si hay un
--  reclamo posterior, la tienda necesita poder mostrar que existió y qué se hizo. La fila
--  queda en la base con deleted_at/deleted_by; el backend la excluye de todas las vistas.
--
-- ORDEN DE DEPLOY
--  1) este script  2) backend  3) frontend.
--  Si el backend sale antes, el listado de arrepentimientos responde 500 (columna inexistente).
--
-- CÓMO APLICAR
--  Supabase -> SQL Editor -> pegar y ejecutar. Es idempotente y transaccional.
--
-- RECUPERAR UNA SOLICITUD ELIMINADA
--  UPDATE public.withdrawal_requests SET deleted_at = NULL, deleted_by = NULL WHERE code = 'ARR-AAAA-NNNN';
--
-- VUELTA ATRÁS (con el backend anterior ya desplegado)
--  ALTER TABLE public.withdrawal_requests DROP COLUMN deleted_at, DROP COLUMN deleted_by;
-- ============================================================================

BEGIN;

ALTER TABLE public.withdrawal_requests
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid;

-- Los listados (admin y "Mis compras") solo leen las no eliminadas.
CREATE INDEX IF NOT EXISTS withdrawal_requests_active_created_idx
  ON public.withdrawal_requests (created_at DESC, id DESC)
  WHERE deleted_at IS NULL;

COMMIT;

NOTIFY pgrst, 'reload schema';
