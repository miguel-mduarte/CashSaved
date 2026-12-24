import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function investments(a, other, b) {
  const { data: wallet, error } = await a.db
    .from("portfolios")
    .insert({ user_id: a.id, name: "Carteira D6" })
    .select("id")
    .single();
  assert.equal(error, null);
  const params = {
    p_id: randomUUID(),
    p_portfolio: wallet.id,
    p_symbol: "D6" + randomUUID().slice(0, 8).toUpperCase(),
    p_market: "B3",
    p_name: "Teste",
    p_asset_type: "stock",
    p_type: "buy",
    p_quantity: "10",
    p_price: "10",
    p_fees: "0",
    p_date: "2025-01-02",
    p_notes: null,
  };
  const send = (db, fields) =>
    db.rpc("record_investment", { ...params, ...fields });
  assert.equal((await send(b.db, {})).error?.code, "42501");
  const buy = await Promise.all([a.db, other].map((db) => send(db, {})));
  assert.deepEqual(
    buy.map((r) => r.error?.code ?? r.data),
    [params.p_id, params.p_id],
  );
  const sell = (db) =>
    send(db, {
      p_id: randomUUID(),
      p_type: "sell",
      p_quantity: "7",
      p_price: "12",
      p_date: "2025-01-03",
    });
  const sales = await Promise.all([sell(a.db), sell(other)]);
  assert.deepEqual(sales.map((r) => r.error?.code ?? "ok").sort(), [
    "P6001",
    "ok",
  ]);
  assert.equal(
    (
      await send(other, {
        p_type: "sell",
        p_id: randomUUID(),
        p_date: "2025-01-01",
      })
    ).error?.code,
    "P6001",
  );
  const { data: snapshot } = await a.db.rpc("investment_snapshot");
  assert.equal(snapshot.transactions.length, 2);
  assert.equal(snapshot.transactions[0].quantity, "7");
  assert.equal(
    (await b.db.rpc("investment_snapshot")).data.transactions.length,
    0,
  );
  console.log(
    "D6 • duas sessões, compra repetida, duas vendas, uma aceita, outra recusada e isolamento.",
  );
}
