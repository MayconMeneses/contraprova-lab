#!/usr/bin/env bash
# Entra como uma empresa que não existe e conta as linhas visíveis em cada tabela com tenant_id.
# Qualquer linha visível é vazamento, menos as sem empresa, que são padrões do sistema e valem para todas.
# Tabela sem dados fica "bloqueado": não prova nada.
set -euo pipefail
falhas=0; ok=0; bloq=0
for t in $(psql "$OWNER" -Atc "SELECT c.table_name FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema, table_name) WHERE c.table_schema='public' AND c.column_name='tenant_id' AND t.table_type='BASE TABLE' ORDER BY 1"); do
  total=$(psql "$SUPER" -Atc "SELECT count(*) FROM \"$t\" WHERE tenant_id IS NOT NULL")
  if [ "$total" = 0 ]; then bloq=$((bloq+1)); echo "BLOQUEADO $t (sem dados)"; continue; fi
  if ! vistas=$(psql "$APP" -v ON_ERROR_STOP=1 -qAt 2>/dev/null <<SQL
BEGIN;
SET LOCAL app.tenant_id = '00000000-0000-7000-8000-0000000000ff';
SELECT count(*) FROM "$t" WHERE tenant_id IS NOT NULL;
ROLLBACK;
SQL
); then bloq=$((bloq+1)); echo "BLOQUEADO $t (sem permissão de leitura)"; continue; fi
  if [ "$vistas" != 0 ]; then falhas=$((falhas+1)); echo "REPROVADO $t: $vistas de $total linhas visíveis"; else ok=$((ok+1)); fi
done
echo "RESUMO aprovado=$ok reprovado=$falhas bloqueado=$bloq"
[ "$falhas" = 0 ]
