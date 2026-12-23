import { chromium } from "playwright-core";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);

export async function verifyLogin(origin) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
  });
  try {
    for (const [width, theme] of [
      [390, "dark"],
      [1280, "light"],
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.name));
      await page.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin
          ? route.continue()
          : route.abort(),
      );
      if (theme === "light")
        await page.addInitScript(() => localStorage.setItem("theme", "light"));
      await page.goto(origin + "/dashboard");
      assert.equal(page.url(), origin + "/login");
      const button = page.getByRole("button", { name: "Continuar com Google" });
      await button.waitFor({ timeout: 5000 });
      assert.equal(
        await page.locator("html.dark").count(),
        Number(theme === "dark"),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.keyboard.press("Tab");
      assert.ok(await button.evaluate((el) => el === document.activeElement));
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => v.id),
      );
      assert.deepEqual(issues, []);
      assert.deepEqual(errors, []);
      console.log("Login, foco e axe", width, theme);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
