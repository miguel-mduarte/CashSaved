// As variáveis públicas do Next são incorporadas no build. Nunca publicar esta cópia.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SUPABASE_URL: "https://ponk.invalid",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_exemplo",
};
for (const args of [
  [require.resolve("next/dist/bin/next"), "build"],
  [
    "scripts/smoke.mjs",
    ...(process.argv.includes("--browser") ? ["--browser"] : []),
  ],
]) {
  execFileSync(process.execPath, args, { env, stdio: "inherit" });
}
