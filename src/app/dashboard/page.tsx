import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const name =
    user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? user?.email;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Bem-vindo, {name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Aqui está um resumo das suas finanças.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Saldo total</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-semibold">R$ 0,00</span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Receitas do mês</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-semibold">R$ 0,00</span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Despesas do mês</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-semibold">R$ 0,00</span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
