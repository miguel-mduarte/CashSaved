export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_PAGES = 100;
export const MAX_ROWS = 5000;
export const TOO_LARGE =
  "Envio muito grande. Suas edições foram mantidas. Remova linhas ou use um período menor.";

// Mede campos e delimitadores multipart e reserva espaço para o protocolo React/Next.
export async function fitsAction(data: FormData) {
  const body = new Response(data);
  return (await body.arrayBuffer()).byteLength <= 1024 * 1024 - 64 * 1024;
}
