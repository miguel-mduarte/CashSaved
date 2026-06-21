-- Adiciona external_id às transações para deduplicação na importação de extratos.
-- OFX: FITID do banco. PDF Mercado Pago: ID da operação.
-- CSV sem ID de operação: external_id fica NULL (sem proteção de duplicata).

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS external_id text;

-- Índice parcial: garante unicidade de external_id por usuário, ignorando NULLs.
CREATE UNIQUE INDEX IF NOT EXISTS transactions_user_external_id_idx
  ON transactions (user_id, external_id)
  WHERE external_id IS NOT NULL;
