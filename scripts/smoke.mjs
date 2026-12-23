// Inicie o build local sem sessão, com destino fictício e sem seguir redirecionamentos.
import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import next from "next";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "https://ponk.invalid");
const app = next({ dev: false, hostname: "127.0.0.1" });
const server = createServer(app.getRequestHandler());
try {
  await app.prepare();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const get = (path) =>
    fetch(origin + path, {
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  const login = await get("/login");
  assert.equal(login.status, 200);
  assert.match(await login.text(), /Continuar com Google/);
  console.log("Login renderizado");
  for (const route of ["/", "/dashboard", "/dashboard/transactions"]) {
    const response = await get(route);
    assert.ok(
      [307, 308].includes(response.status),
      route + " deveria redirecionar",
    );
    assert.equal(
      new URL(response.headers.get("location"), origin).pathname,
      "/login",
    );
    await response.body?.cancel();
    console.log(route, "→ /login sem sessão");
  }
} finally {
  server.close();
  await app.close();
}
