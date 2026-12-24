import { readCash, CashUnavailable } from "@/lib/cash-read";
import { businessDay } from "@/lib/civil-date";
import { projectCash } from "@/lib/cash";
import { redirect } from "next/navigation";
import { InstallmentSimulator } from "@/components/forecast/installment-simulator";
import { createClient } from "@/lib/supabase/server";

export default async function SimulatorRoute() {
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
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Simulador de parcelamento
        </h1>
        <p className="text-sm text-muted-foreground">
          Veja o impacto de uma compra à vista ou parcelada sobre a sua
          previsão.
        </p>
      </div>

      {cash.warning || cash.overdue ? (
        <div role="alert">
          {cash.warning || "Revise as previsões vencidas antes de simular."}{" "}
          <a className="underline" href="/dashboard/forecast">
            Revisar previsão
          </a>
        </div>
      ) : (
        <InstallmentSimulator
          key={cash.today}
          months={months}
          startingBalance={startingBalance}
        />
      )}
    </div>
  );
}
