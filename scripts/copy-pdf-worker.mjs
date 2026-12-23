// Copia o worker do pdfjs-dist para public/ para que o navegador o carregue em
// runtime. Roda no postinstall, garantindo que a versão do worker sempre casa
// com a do pacote instalado.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(
  root,
  "node_modules",
  "pdfjs-dist",
  "build",
  "pdf.worker.min.mjs",
);
const destination = join(root, "public", "pdf.worker.min.mjs");

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);

console.log("[copy-pdf-worker] public/pdf.worker.min.mjs atualizado");
