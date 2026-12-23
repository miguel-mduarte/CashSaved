import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { inspectChange, inspectFile } from "./policy.mjs";

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8" }).trimEnd();
const paths = git("ls-files", "-z").split("\0").filter(Boolean);
const errors = [];
const documents = new Map();
for (const file of paths) {
  if (!existsSync(file)) {
    errors.push(file + " · ausente do checkout, confira o índice");
    continue;
  }
  if (!lstatSync(file).isFile()) {
    errors.push(`${file} · tipo de arquivo não suportado`);
    continue;
  }
  const data = readFileSync(file);
  const content = data.includes(0) ? "" : data.toString("utf8");
  errors.push(...inspectFile(file, content));
  if (file.endsWith(".md")) documents.set(file, content);
}

for (const file of [
  "AGENTS.md",
  "CLAUDE.md",
  "WORKFLOW.md",
  "README.md",
  "docs/agentes/seguranca.md",
  "docs/agentes/testes.md",
  "docs/agentes/qualidade.md",
]) {
  if (!documents.get(file)?.trim())
    errors.push(`${file} · guia ausente ou vazio`);
}
if (!/^@AGENTS\.md\s*$/m.test(documents.get("CLAUDE.md") ?? "")) {
  errors.push("CLAUDE.md · restaure a referência comum a AGENTS.md");
}
for (const [file, content] of documents) {
  if (
    !file.startsWith("docs/") &&
    !["README.md", "AGENTS.md", "WORKFLOW.md", "DOCUMENTACAO.md"].includes(file)
  )
    continue;
  for (const [, link] of content.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(?:https?:|mailto:)/i.test(link)) continue;
    const [target, anchor] = decodeURIComponent(link).split("#");
    const dest = target ? posix.join(posix.dirname(file), target) : file;
    if (!paths.includes(dest) || !existsSync(dest)) {
      errors.push(`${file} · destino ausente em ${link}`);
    } else if (anchor && documents.has(dest)) {
      const headings = [...documents.get(dest).matchAll(/^#+ (.+)$/gm)].map(
        ([, title]) =>
          title
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{N}_ -]/gu, "")
            .replaceAll(" ", "-"),
      );
      if (!headings.includes(anchor))
        errors.push(`${file} · seção ausente em ${link}`);
    }
  }
}

function resolveBase() {
  const requested = process.env.QUALITY_BASE;
  if (requested && !/^0+$/.test(requested)) {
    if (!/^[0-9a-f]{40}$/i.test(requested))
      throw Error("QUALITY_BASE exige um SHA completo");
    return requested;
  }
  try {
    return git("merge-base", "origin/develop", "HEAD");
  } catch {
    if (process.env.GITHUB_ACTIONS) throw Error("Base ausente no CI");
    console.warn(
      "Sem origin/develop. Comparando as alterações locais com HEAD.",
    );
    return "HEAD";
  }
}
const base = resolveBase();
const changeList = git(
  "diff",
  "--name-status",
  "-z",
  "--no-renames",
  base,
  "--",
).split("\0");
const lastMigration = git(
  "ls-tree",
  "-r",
  "--name-only",
  base,
  "--",
  "database/migrations",
)
  .split("\n")
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .at(-1);
const changed = [];
for (let i = 0; i + 1 < changeList.length; i += 2) {
  const file = changeList[i + 1];
  changed.push(file);
  errors.push(...inspectChange(changeList[i], file, lastMigration));
}
try {
  git("diff", "--check", base, "--");
} catch {
  errors.push(
    "Revise espaços ou marcadores de conflito com git diff --check contra a base.",
  );
}
if (
  changed.some((file) => /\.(tsx?|jsx?|mjs|sql)$/.test(file)) &&
  !changed.some((file) => /\.(?:spec|check|test)\.[cm]?[jt]sx?$/.test(file))
) {
  console.warn(
    "Código alterado sem mudança de teste. Indique na revisão qual caso existente demonstra o comportamento.",
  );
}
if (errors.length) {
  for (const message of errors) console.error(message);
  process.exitCode = 1;
} else {
  console.log(
    `Repositório verificado · ${paths.length} arquivos no Git · base ${base.slice(0, 12)}`,
  );
}
