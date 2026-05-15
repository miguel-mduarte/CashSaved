import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

type Accent = "neutral" | "success" | "destructive";

interface SummaryCardProps {
  title: string;
  amount: string;
  icon: React.ReactNode;
  accent?: Accent;
}

const accentBorder: Record<Accent, string> = {
  neutral: "border-b-4 border-border",
  success: "border-b-4 border-success",
  destructive: "border-b-4 border-destructive",
};

const accentIcon: Record<Accent, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/10 text-success",
  destructive: "bg-destructive/10 text-destructive",
};

function SummaryCard({ title, amount, icon, accent = "neutral" }: SummaryCardProps) {
  return (
    <Card className={cn(accentBorder[accent])}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-full",
            accentIcon[accent]
          )}
        >
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <span className="text-2xl font-semibold">{amount}</span>
      </CardContent>
    </Card>
  );
}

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
        <SummaryCard
          title="Saldo total"
          amount="R$ 0,00"
          icon={<Wallet className="size-4" />}
          accent="neutral"
        />
        <SummaryCard
          title="Receitas do mês"
          amount="R$ 0,00"
          icon={<TrendingUp className="size-4" />}
          accent="success"
        />
        <SummaryCard
          title="Despesas do mês"
          amount="R$ 0,00"
          icon={<TrendingDown className="size-4" />}
          accent="destructive"
        />
      </div>
    </div>
  );
}
