import { MAX_PAGES, MAX_FILE_BYTES } from "./limits";
// Extração de texto de PDF no navegador via pdfjs-dist.
//
// A ordem do content-stream do PDF (a ordem em que os itens de texto aparecem)
// é a leitura confiável para extratos como o do Mercado Pago — reconstruir por
// geometria embaralharia as colunas Valor/Saldo. Por isso preservamos a ordem
// dos itens e quebramos linha apenas no marcador `hasEOL` do pdfjs.

type PdfTextItem = {
  str?: string;
  hasEOL?: boolean;
};

let workerConfigured = false;

export async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");

  if (!workerConfigured) {
    // Worker copiado para public/ pelo postinstall (scripts/copy-pdf-worker.mjs).
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    workerConfigured = true;
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const lines: string[] = [];

  try {
    if (doc.numPages > MAX_PAGES) throw new RangeError();
    let chars = 0;
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      let current = "";

      for (const item of content.items as PdfTextItem[]) {
        if (typeof item.str !== "string") {
          continue;
        }

        chars += item.str.length + 1;
        if (chars > MAX_FILE_BYTES) throw new RangeError();
        current += item.str;

        if (item.hasEOL) {
          lines.push(current.trim());
          current = "";
        }
      }

      if (current.trim()) {
        lines.push(current.trim());
      }
    }
  } finally {
    await doc.destroy();
  }

  return lines.join("\n");
}
