-- Variáveis que antes existiam só como valor fixo no código (fallback).
-- Rodar uma vez no banco existente; idempotente (não sobrescreve valor já ajustado).
INSERT INTO variaveis_sistema (chave, valor, valor_numerico, tipo, descricao, categoria, editavel)
VALUES
  ('CHAT_POLLING_MS', '5000', 5000, 'numero', 'Intervalo de polling do chat em milissegundos.', 'chat', true),
  ('CAMINHO_LOG_JOBS_WORKER', '/var/logs/uaifrila/jobs-worker', NULL, 'string', 'Diretorio dos logs em arquivo do uaifrila-jobs-worker (um arquivo por dia).', 'log', true)
ON CONFLICT (chave) DO NOTHING;
