import { readCash, CashUnavailable } from "@/lib/cash-read";
import { businessDay } from "@/lib/civil-date";
import { projectCash } from "@/lib/cash";
import { redirect } from "next/navigation";
import { ForecastPage } from "@/components/forecast/forecast-page";
import { createClient } from "@/lib/supabase/server";

type ForecastRouteProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  created: "Planejamento criado com sucesso.",
  updated: "Planejamento atualizado com sucesso.",
  deleted: "Planejamento excluido com sucesso.",
  "override-updated": "Mes especifico ajustado com sucesso.",
  "override-reset": "Ajuste mensal removido com sucesso.",
  invalid: "Revise os campos e tente novamente.",
  "not-found": "Planejamento nao encontrado.",
  error: "Nao foi possivel concluir a operacao agora.",
};

export default async function ForecastRoute({
  searchParams,
}: ForecastRouteProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const data = await readCash(supabase);
  if (!data) return <CashUnavailable />;
  const cash = projectCash(data, businessDay());
  const { months, startingBalance } = cash;
  const statusMessage = params?.status
    ? statusMessages[params.status]
    : undefined;

  return (
    <ForecastPage
      months={months}
      plannedExpenses={data.plans}
      warning={cash.warning}
      overdue={cash.overdue}
      overrides={data.overrides}
      startingBalance={startingBalance}
      statusMessage={statusMessage}
    />
  );
}
