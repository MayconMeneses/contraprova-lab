-- +goose Up
-- Erro plantado: a regra existe, mas deixa qualquer empresa ler.
ALTER POLICY ticket_messages_tenant ON ticket_messages USING (true);

-- +goose Down
ALTER POLICY ticket_messages_tenant ON ticket_messages USING (tenant_id = app_current_tenant());
