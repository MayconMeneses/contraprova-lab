// Aplica um erro na cópia. Uso: node erros.mjs <erro> <pasta do projeto>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const [nome, raiz] = process.argv.slice(2);
const ERROS = {
  E1: ["server/routers/admin/tables.ts", "{ ...input, clientOperationId: input.operationId }", "{ ...input }"],
  E2: ["server/routers/order.ts", "        clientOperationId: input.operationId,\n        now,\n", "        now,\n"],
  E3: ["server/payments/repositories/webhookEvents.ts", 'if (code === "ER_DUP_ENTRY") return { alreadyProcessed: true };', 'if (code === "ER_DUP_ENTRY") return { alreadyProcessed: false };'],
};
if (nome !== "base") {
  const [arquivo, antes, depois] = ERROS[nome];
  const alvo = path.join(raiz, arquivo);
  const texto = readFileSync(alvo, "utf8");
  if (texto.split(antes).length !== 2) throw new Error(`Trecho de ${nome} não encontrado uma única vez`);
  writeFileSync(alvo, texto.replace(antes, depois));
}
console.log("aplicado:", nome);
