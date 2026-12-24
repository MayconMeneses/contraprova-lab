-- +goose Up
-- Erro plantado: a regra existe, mas deixa qualquer empresa ler.
ALTER POLICY project_costs_tenant ON project_costs USING (true);

-- +goose Down
ALTER POLICY project_costs_tenant ON project_costs USING (tenant_id = app_current_tenant());
