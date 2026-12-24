import { globSync } from "node:fs";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { relative } from "node:path";
import { checkSuite } from "./policy.mjs";

// O mínimo de cada conjunto deve acompanhar as regressões permanentes.
const minimum = new Map([
  ["financeiro.test.mjs", 11],
  ["grafico.test.mjs", 1],
  ["previsao.test.mjs", 13],
  ["politica.test.mjs", 6],
  ["banco.test.mjs", 12],
  ["saldos.test.mjs", 8],
  ["importacao.test.mjs", 10],
]);
const counts = new Map();
const files = globSync("tests/**/*.test.mjs");
const names = files.map((file) => relative("tests", file));
let summary;
const stream = run({ files, concurrency: 2 });
stream.on("test:fail", () => {
  process.exitCode = 1;
});
stream.on("test:pass", ({ file, skip, todo }) => {
  const name = relative("tests", file);
  const stats = counts.get(name) ?? {
    passed: 0,
    failed: 0,
    skipped: 0,
    todo: 0,
  };
  stats[skip ? "skipped" : todo ? "todo" : "passed"]++;
  counts.set(name, stats);
});
stream.on("test:summary", (result) => {
  if (!result.file) summary = result;
});
stream.on("end", () => {
  if (!summary?.success || checkSuite(summary.counts, files.length).length) {
    console.error("Execução incompleta ou com falhas", summary?.counts);
    process.exitCode = 1;
  }
  for (const name of new Set([...minimum.keys(), ...names])) {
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
