import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Só a licença é simulada; rota, regra e banco são os reais.
const licenca = vi.hoisted(() => ({ getLicenseSnapshot: vi.fn() }));
vi.mock("./_core/license", () => licenca);

import { restaurantTables, tableBillPayments, tableSessions } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db/client";
import { markWebhookEventOnce } from "./payments/repositories/webhookEvents";
import { appRouter } from "./routers";

const ctx = { user: { id: 1, role: "staff" }, req: { ip: "203.0.113.61", protocol: "https", headers: {} }, res: {} } as unknown as TrpcContext;

describe("contraprova: a mesma operação enviada duas vezes", () => {
  let mesa = 0;
  let comanda = 0;
  beforeAll(async () => {
    licenca.getLicenseSnapshot.mockResolvedValue({ planKey: "essencial", planName: "Essencial", status: "trial", features: ["tables_qr", "commands"], limits: {}, lockedFeatures: {}, currentPeriodEnd: null, syncedAt: Date.now(), lastSyncOk: true });
    const db = (await getDb())!;
    const now = Date.now();
    mesa = Number((await db.insert(restaurantTables).values({ label: "CONTRAPROVA", qrToken: `c${now}`, createdAt: now, updatedAt: now }))[0].insertId);
    comanda = Number((await db.insert(tableSessions).values({ tableId: mesa, status: "OPEN", openedAt: now, createdAt: now, updatedAt: now }))[0].insertId);
  });
  afterAll(async () => {
    const db = (await getDb())!;
    await db.delete(tableBillPayments).where(eq(tableBillPayments.tableSessionId, comanda));
    await db.delete(tableSessions).where(eq(tableSessions.id, comanda));
    await db.delete(restaurantTables).where(eq(restaurantTables.id, mesa));
  });

  const pagamentos = async () => (await getDb())!.select().from(tableBillPayments).where(eq(tableBillPayments.tableSessionId, comanda));

  it("pagamento repetido em sequência e ao mesmo tempo grava uma vez por operação", async () => {
    const api = appRouter.createCaller(ctx);
    const pagar = (operationId: string) => api.admin.recordBillPayment({ sessionId: comanda, method: "PIX", amountCents: 1500, operationId });
    await pagar("contraprova-seq-1");
    await pagar("contraprova-seq-1");
    expect(await pagamentos()).toHaveLength(1);
    await Promise.all([pagar("contraprova-par-1"), pagar("contraprova-par-1")]);
    expect(await pagamentos()).toHaveLength(2);
  });

  it("aviso repetido é reconhecido como já processado", async () => {
    const chave = `contraprova:${Date.now()}`;
    expect(await markWebhookEventOnce("contraprova", chave)).toEqual({ alreadyProcessed: false });
    expect(await markWebhookEventOnce("contraprova", chave)).toEqual({ alreadyProcessed: true });
  });
});
