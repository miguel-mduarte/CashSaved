import { createServerClient } from "@supabase/ssr";
import { chromium } from "playwright-core";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import assert from "node:assert/strict";

export async function review(url, key, session, read, db) {
  const cookies = new Map();
  const auth = createServerClient(url, key, {
    cookies: {
      getAll: () => Array.from(cookies, ([name, value]) => ({ name, value })),
      setAll: (items) =>
        items.forEach(({ name, value }) => cookies.set(name, value)),
    },
  });
  const { error } = await auth.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  assert.ok(!error);
  const host = "127.0.0.1";
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const port = String(probe.address().port);
  const origin = "http://" + host + ":" + port;
  await new Promise((resolve) => probe.close(resolve));
  const require = createRequire(import.meta.url);
  const app = spawn(
    process.execPath,
    [require.resolve("next/dist/bin/next"), "dev", "-H", host, "-p", port],
    {
      env: {
        ...process.env,
        NEXT_TELEMETRY_DISABLED: "1",
        PONK_LOCAL_TEST: "1",
        NEXT_PUBLIC_SUPABASE_URL: url,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
      },
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  let browser;
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(Error("Next não iniciou")),
        60000,
      );
      app.stdout.on("data", (chunk) => {
        if (/Ready in/i.test(String(chunk))) {
          clearTimeout(timeout);
          resolve();
        }
      });
      app.on("exit", () => {
        clearTimeout(timeout);
        reject(Error("Next encerrou antes da revisão"));
      });
    });
    browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
    const page = await browser.newPage();
    page.setDefaultTimeout(60000);
    await page
      .context()
      .addCookies(
        Array.from(cookies, ([name, value]) => ({ name, value, url: origin })),
      );
    await page.route("**/*", (route) =>
      [origin, url].includes(new URL(route.request().url()).origin)
        ? route.continue()
        : route.abort(),
    );
    await page.goto(origin + "/dashboard/simulator");
    await page
      .getByText(/Confirme o saldo e a data/)
      .first()
      .waitFor();
    const snapshot = await db.rpc("cash_snapshot");
    assert.equal(snapshot.error, null);
    const account = snapshot.data.accounts[0];
    assert.equal(account.opening_date, null);
    await page.goto(origin + "/dashboard/accounts");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Ações de Teste" }).press("Enter");
    await page
      .getByRole("menuitem", { name: "Editar" })
      .press("Enter", { timeout: 8000 });
    await page.locator('input[name="opening_date"]').fill("2020-01-01");
    await page.locator('input[name="confirmed"]').check();
    await page
      .getByRole("button", { name: "Salvar alterações" })
      .press("Enter");
    await page
      .getByText("Pendente", { exact: true })
      .first()
      .waitFor({ state: "hidden", timeout: 15000 });
    assert.equal(
      (await db.rpc("cash_snapshot")).data.accounts[0].opening_date,
      "2020-01-01",
    );
    await page.goto(origin + "/dashboard/simulator");
    await page.locator("#installment-product").waitFor();
    await page.goto(origin + "/dashboard/forecast");
    await page.getByText("Conciliar previsões com lançamentos").waitFor();
    console.log(
      "D7 • abertura pendente, saldo confirmado, simulador e previsão.",
    );
    await page.goto(origin + "/dashboard/investments");
    await page.getByText("Resultado realizado em vendas").waitFor();
    await page
      .getByText(/R\$\s*14,00/)
      .first()
      .waitFor();
    await page
      .getByText(/R\$\s*30,00/)
      .first()
      .waitFor();
    await page.getByRole("button", { name: "Nova operação" }).click();
    await page.locator("#asset-symbol").fill("D6WEB");
    await page.locator('[name="asset_name"]').fill("Ativo de teste");
    await page.locator("#operation-quantity").fill("0.00000001");
    await page.locator("#operation-price").fill("10.12345678");
    await page
      .getByRole("button", { name: "Registrar operação" })
      .press("Enter");
    await page.waitForURL(
      (u) => u.searchParams.get("status") === "operation-created",
    );
    await page.getByText("D6WEB", { exact: true }).first().waitFor();
    console.log(
      "D6 • custo, resultado realizado e nova compra com oito casas.",
    );
    async function confirm(stale) {
      await page.goto(origin + "/dashboard/import", {
        waitUntil: "networkidle",
      });
      await page.locator('input[type="file"]').setInputFiles({
        name: "teste.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "Data Lançamento;Histórico;Descrição;Valor;Saldo\n29/02/2028;Pix;Revisado;-10,25;0",
        ),
      });
      const submit = page.getByRole("button", {
        name: /Importar 1 transação/i,
      });
      await submit.waitFor();
      assert.ok(await submit.isDisabled());
      if (stale) {
        await page
          .getByRole("combobox", { name: "Conta ou cartão de destino" })
          .click();
        await page.getByRole("option", { name: /Teste/ }).click();
      } else {
        await page
          .getByRole("checkbox", { name: "Confirmo a conta sugerida" })
          .check();
      }
      await submit.click();
      const replace = page.getByRole("button", {
        name: "Substituir pelas importadas",
      });
      await replace.waitFor();
      if (stale) {
        const { id } = await read();
        const { error } = await db
          .from("transactions")
          .update({ title: "Editado" })
          .eq("id", id);
        assert.ok(!error);
      }
      await replace.click();
      await page.waitForURL(
        (u) => u.searchParams.get("status") === (stale ? "stale" : "created"),
      );
      assert.equal((await read()).title, stale ? "Editado" : "Revisado");
    }
    await page.goto(origin + "/dashboard/import", { waitUntil: "networkidle" });
    await page.locator('input[type="file"]').setInputFiles({
      name: "datas.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Data,Valor,Identificador,Descrição\n28/02/2027,10,01,A\n29/02/2027,-5,02,B",
      ),
    });
    await page.getByText(/Data inválida no extrato.*linha 3/).waitFor();
    await confirm(true);
    const update = await db
      .from("accounts")
      .update({ bank: "Inter" })
      .eq("name", "Teste");
    assert.ok(!update.error);
    await confirm(false);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(origin + "/dashboard/import", { waitUntil: "networkidle" });
    await page.locator('input[type="file"]').setInputFiles({
      name: "teste.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Data Lançamento;Histórico;Descrição;Valor;Saldo\n29/02/2028;Pix;Revisado;-10,25;0",
      ),
    });
    await page
      .getByRole("checkbox", { name: "Confirmo a conta sugerida" })
      .check();
    await page.getByRole("button", { name: /Importar 1 transação/i }).click();
    const pick = page.getByLabel(/Decisão para Revisado/);
    await pick.selectOption("add");
    const accept = page.getByRole("button", { name: "Confirmar e importar" });
    await accept.focus();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await accept.press("Enter");
    await page.waitForURL((u) => u.searchParams.get("status") === "created");
    const { data: items } = await db.from("transactions").select("amount");
    assert.equal(items.length, 2);
    const { data: receipt } = await db
      .from("import_receipts")
      .select("request_id")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    await page.goto(origin + "/dashboard/import?attempt=" + receipt.request_id);
    await page.reload();
    await page.getByText(/Confirmação encontrada/).waitFor();
    await page.goto(origin + "/dashboard/investments");
    await page.getByText("0,00000001", { exact: true }).waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log("D5 • manter ambos, recibo após recarga e teclado a 390 px.");
    console.log(
      "Revisão autenticada: edição concorrente preservada e substituição confirmada.",
    );
  } finally {
    await browser?.close();
    app.kill("SIGTERM");
  }
}
