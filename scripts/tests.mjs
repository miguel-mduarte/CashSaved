import { globSync } from "node:fs";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { basename } from "node:path";
import { checkSuite } from "./policy.mjs";

// O mínimo de cada conjunto deve acompanhar as regressões permanentes.
const minimum = new Map([
  ["financeiro.test.mjs", 6],
  ["grafico.test.mjs", 1],
  ["previsao.test.mjs", 5],
  ["politica.test.mjs", 3],
]);
const counts = new Map();
const stream = run({ files: globSync("tests/**/*.test.mjs"), concurrency: 2 });
stream.on("test:fail", () => {
  process.exitCode = 1;
});
stream.on("test:pass", ({ file, skip, todo }) => {
  const name = basename(file);
  const stats = counts.get(name) ?? {
    passed: 0,
    failed: 0,
    skipped: 0,
    todo: 0,
  };
  stats[skip ? "skipped" : todo ? "todo" : "passed"]++;
  counts.set(name, stats);
});
stream.on("end", () => {
  for (const name of new Set([...minimum.keys(), ...counts.keys()])) {
    const stats = counts.get(name) ?? {
      passed: 0,
      failed: 0,
      skipped: 0,
      todo: 0,
    };
    for (const reason of checkSuite(stats, minimum.get(name) ?? 1)) {
      console.error(name, reason);
      process.exitCode = 1;
    }
  }
});
stream.compose(spec).pipe(process.stdout);
