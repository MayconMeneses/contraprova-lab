-- +goose Up
-- Erro plantado: a regra existe, mas deixa qualquer empresa ler.
ALTER POLICY work_orders_tenant ON work_orders USING (true);

-- +goose Down
ALTER POLICY work_orders_tenant ON work_orders USING (tenant_id = app_current_tenant());
