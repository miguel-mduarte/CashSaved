// Inicie o build local sem sessão, com destino fictício e sem seguir redirecionamentos.
import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import next from "next";
assert.equal(
  process.env.NEXT_PUBLIC_SUPABASE_URL === "https://ponk.invalid",
  true,
  "Destino de teste obrigatório",
);
assert.equal(
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === "sb_publishable_exemplo",
  true,
  "Chave fictícia obrigatória",
);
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
  if (process.argv.includes("--browser"))
    await (await import("./browser.mjs")).verifyLogin(origin);
  for (const route of [
    "/",
    "/dashboard",
    "/dashboard/accounts",
    "/dashboard/categories",
    "/dashboard/forecast",
    "/dashboard/help",
    "/dashboard/more",
    "/dashboard/settings",
    "/dashboard/transactions",
    "/dashboard/import",
    "/dashboard/simulator",
    "/dashboard/investments",
  ]) {
    const response = await get(route);
    assert.ok(
      [307, 308].includes(response.status),
      route + " deveria redirecionar",
    );
    assert.equal(
      new URL(response.headers.get("location"), origin).href,
      origin + "/login",
    );
    await response.body?.cancel();
    console.log(route, "→ /login sem sessão");
  }
} catch (error) {
  // O servidor Next instala um handler de uncaughtException. Propague a falha ao CI.
  process.exitCode = 1;
  console.error(error);
} finally {
  server.close();
  await app.close();
}
