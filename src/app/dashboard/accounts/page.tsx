import { redirect } from "next/navigation";
import { CreditCard as CreditCardIcon, Plus } from "lucide-react";
import { AccountForm } from "@/components/accounts/account-form";
import { AccountList } from "@/components/accounts/account-list";
import { AccountsSummary } from "@/components/accounts/accounts-summary";
import { CreditCardForm } from "@/components/accounts/credit-card-form";
import { CreditCardList } from "@/components/accounts/credit-card-list";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { StatusBanner } from "@/components/ui/status-banner";
import { createClient } from "@/lib/supabase/server";
import type {
  Account,
  AccountsSummary as AccountsSummaryData,
  CreditCard,
} from "@/types/account";

type AccountsPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const statusMessages: Record<string, string> = {
  "account-created": "Conta criada com sucesso.",
  "account-updated": "Conta atualizada com sucesso.",
  "account-deleted": "Conta excluída com sucesso.",
  "card-created": "Cartão criado com sucesso.",
  "card-updated": "Cartão atualizado com sucesso.",
  "card-deleted": "Cartão excluído com sucesso.",
  "bulk-deleted": "Itens excluídos com sucesso.",
  invalid: "Revise os campos e tente novamente.",
  "not-found": "Registro não encontrado.",
  error: "Não foi possível concluir a operação agora.",
};

function buildSummary(
  accounts: Account[],
  cards: CreditCard[]
): AccountsSummaryData {
  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.initial_balance),
    0
  );
  const totalLimit = cards.reduce(
    (total, card) => total + Number(card.credit_limit),
    0
  );
  const usedLimit = cards.reduce(
    (total, card) => total + Number(card.used_amount),
    0
  );

  return {
    totalBalance,
    totalLimit,
    usedLimit,
    availableLimit: totalLimit - usedLimit,
  };
}

export default async function AccountsPage({ searchParams }: AccountsPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [accountsResult, cardsResult] = await Promise.all([
    supabase
      .from("accounts")
      .select(
        "id, user_id, name, bank, type, initial_balance, color, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("name"),
    supabase
      .from("credit_cards")
      .select(
        "id, user_id, account_id, name, bank, brand, credit_limit, used_amount, closing_day, due_day, color, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("name"),
  ]);

  const accounts = (accountsResult.data ?? []) as Account[];
  const cards = (cardsResult.data ?? []) as CreditCard[];
  const summary = buildSummary(accounts, cards);
  const statusMessage = params?.status
    ? statusMessages[params.status]
    : undefined;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas</h1>
          <p className="text-sm text-muted-foreground">
            Centralize contas bancárias e cartões para acompanhar saldos e
            limites.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <FormDialog
            title="Nova conta"
            description="Cadastre uma conta bancária para acompanhar o saldo."
            trigger={
              <Button className="flex-[2] sm:flex-none">
                <Plus className="size-4" />
                Nova conta
              </Button>
            }
          >
            <AccountForm embedded />
          </FormDialog>
          <FormDialog
            title="Novo cartão"
            description="Cadastre um cartão de crédito vinculado a uma conta."
            trigger={
              <Button
                variant="outline"
                disabled={accounts.length === 0}
                className="flex-[1] sm:flex-none"
              >
                <CreditCardIcon className="size-4" />
                Novo cartão
              </Button>
            }
          >
            <CreditCardForm accounts={accounts} embedded />
          </FormDialog>
        </div>
      </div>

      <StatusBanner message={statusMessage} />

      <AccountsSummary summary={summary} />

      <AccountList accounts={accounts} />

      <CreditCardList cards={cards} accounts={accounts} />
    </div>
  );
}
