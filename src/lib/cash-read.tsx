import type { CashSnapshot } from "@/lib/cash";
import type { createClient } from "@/lib/supabase/server";

export async function readCash(
  client: Awaited<ReturnType<typeof createClient>>,
): Promise<CashSnapshot | null> {
  try {
    const { data, error } = await client.rpc("cash_snapshot");
    if (
      error ||
      !data ||
      ![
        "accounts",
        "cards",
        "categories",
        "transactions",
        "plans",
        "overrides",
      ].every((k) => Array.isArray(data[k]))
    )
      return null;
    return data;
  } catch {
    return null;
  }
}
export function CashUnavailable() {
  return (
    <div role="alert">
      Dados financeiros indisponíveis. Nenhum saldo foi estimado. Atualize a
      página para tentar novamente.
    </div>
  );
}
