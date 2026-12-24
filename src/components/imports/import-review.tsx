"use client";
import { Opening } from "@/components/accounts/opening";
import { fitsAction, TOO_LARGE } from "@/lib/imports/limits";
import { sumMoney } from "@/lib/money";

import { useRef, useTransition, useState } from "react";
import {
  Building2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  analyzeImportConflicts,
  createImportedTransactions,
  type ImportConflict,
} from "@/actions/imports";
import { createAccountForImport } from "@/actions/accounts";
import { createCategoryFromSuggestion } from "@/actions/categories";
import { BankPicker } from "@/components/accounts/bank-picker";
import { TransactionSourceSelect } from "@/components/transactions/transaction-source-select";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { normalizeText, suggestCategoryName } from "@/lib/imports/categorize";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { Account, CreditCard } from "@/types/account";
import { accountTypeLabels, accountTypes } from "@/types/account";
import {
  categoryColors,
  categoryTypeLabels,
  type Category,
} from "@/types/category";

export type ReviewRow = {
  key: string;
  date: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  category_id: string | null;
  external_id?: string | null;
};

type ImportReviewProps = {
  rows: ReviewRow[];
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  defaultSource: string;
  bank: string | null;
  bankAccountMatch: "found" | "not-found" | null;

  isCreatingCategory: boolean;
  onUpdateCategory: (key: string, categoryId: string | null) => void;
  onCreateCategory: (name: string, type: "income" | "expense") => void;
  onRemove: (key: string) => void;
  onReset: () => void;
  onAccountCreated: (account: Account) => void;
  onCategoryCreated: (category: Category, rowKey: string) => void;
};

export function ImportReview({
  rows,
  categories,
  accounts,
  cards,
  defaultSource,
  bank,
  bankAccountMatch,

  isCreatingCategory,
  onUpdateCategory,
  onCreateCategory,
  onRemove,
  onReset,
  onAccountCreated,
  onCategoryCreated,
}: ImportReviewProps) {
  const [createAccountOpen, setCreateAccountOpen] = useState(false);
  const [createAccountError, setCreateAccountError] = useState(false);
  const [isCreatingAccount, startCreateAccount] = useTransition();
  const [createCategoryFor, setCreateCategoryFor] = useState<{
    key: string;
    type: "income" | "expense";
  } | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryColor, setNewCategoryColor] = useState<string>(
    categoryColors[0].value,
  );
  const [newCategoryError, setNewCategoryError] = useState(false);
  const [isCreatingNewCategory, startCreatingNewCategory] = useTransition();

  const formRef = useRef<HTMLFormElement>(null);
  const [uncertain, setUncertain] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [source, setSource] = useState(defaultSource);
  const [confirmed, setConfirmed] = useState(false);
  const needsConfirmation =
    bankAccountMatch === "found" && source === defaultSource && !confirmed;
  const canImport = Boolean(source) && !needsConfirmation && rows.length > 0;

  const [isImporting, startImport] = useTransition();
  const [conflicts, setConflicts] = useState<ImportConflict[] | null>(null);
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const revision = useRef("");
  const retry = useRef<FormData | null>(null);

  async function send(data: FormData) {
    if (!(await fitsAction(data))) {
      setAnalysisError(TOO_LARGE);
      return;
    }
    const url = new URL(location.href);
    url.search = "";
    url.searchParams.set("attempt", String(data.get("request")));
    history.replaceState(null, "", url);
    retry.current = data;
    try {
      const failure = await createImportedTransactions(data);
      if (failure) setAnalysisError(failure.message);
      retry.current = null;
      setUncertain(false);
    } catch (error) {
      if (error instanceof Error && error.message === "NEXT_REDIRECT")
        throw error;
      setUncertain(true);
      setAnalysisError(
        "Conexão interrompida. Recarregue para consultar o recibo ou repita a mesma confirmação.",
      );
    }
  }

  function confirm(
    data: FormData,
    list: ImportConflict[],
    decisions: Record<string, string>,
  ) {
    const byKey = new Map(list.map((c) => [c.key, c]));
    const choices = rows.map(({ key }) => {
      const conflict = byKey.get(key);
      if (!conflict) return "auto";
      const choice = decisions[key];
      const selected = conflict.candidates.find((c) => c.id === choice);
      return selected ? { id: selected.id, version: selected.version } : choice;
    });
    data.set("choices", JSON.stringify(choices));
    data.set("revision", revision.current);
    data.set("request", crypto.randomUUID());
    setConflicts(null);
    return send(data);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canImport || isImporting) return;
    const data = new FormData(event.currentTarget);
    startImport(async () => {
      setAnalysisError("");
      if (retry.current) return send(retry.current);
      if (!(await fitsAction(data))) {
        setAnalysisError(TOO_LARGE);
        return;
      }
      const result = await analyzeImportConflicts(data).catch(() => null);
      if (!result?.ok) {
        setAnalysisError(
          result?.message ??
            "A análise falhou. Confira os dados e tente novamente.",
        );
        return;
      }
      revision.current = result.revision;
      if (!result.conflicts.length) return confirm(data, [], {});
      setDecisions({});
      setConflicts(result.conflicts);
    });
  }

  function submitReview(choices: Record<string, string>) {
    if (!formRef.current || !conflicts) return;
    const data = new FormData(formRef.current);
    startImport(async () => confirm(data, conflicts, choices));
  }

  const incomeTotal = sumMoney(
    rows.filter((row) => row.type === "income").map((row) => row.amount),
  );
  const expenseTotal = sumMoney(
    rows.filter((row) => row.type === "expense").map((row) => row.amount),
  );
  const categorizedCount = rows.filter((row) => row.category_id).length;

  const existingByType = new Set(
    categories.map(
      (category) => `${category.type}:${normalizeText(category.name)}`,
    ),
  );
  const suggestionMap = new Map<
    string,
    { name: string; type: "income" | "expense"; count: number }
  >();

  for (const row of rows) {
    if (row.category_id) continue;

    const name = suggestCategoryName(row.description, row.type);
    if (!name) continue;

    const key = `${row.type}:${normalizeText(name)}`;
    if (existingByType.has(key)) continue;

    const existing = suggestionMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      suggestionMap.set(key, { name, type: row.type, count: 1 });
    }
  }

  const categorySuggestions = [...suggestionMap.values()].sort(
    (a, b) => b.count - a.count,
  );

  const payload = JSON.stringify(
    rows.map((row) => ({
      key: row.key,
      date: row.date,
      description: row.description,
      amount: row.amount,
      type: row.type,
      category_id: row.category_id,
      external_id: row.external_id ?? null,
    })),
  );

  const txLabel = rows.length === 1 ? "transação" : "transações";
  const infoText =
    rows.length === 0
      ? "Nenhuma transação selecionada."
      : `${rows.length} ${txLabel}${bank ? ` · ${bank}` : ""}`;

  const bankDisplayName = bank?.replace(/-/g, " ") ?? "";

  function handleCreateAccount(formData: FormData) {
    setCreateAccountError(false);
    startCreateAccount(async () => {
      const result = await createAccountForImport(formData);
      if (!result.ok) {
        setCreateAccountError(true);
        return;
      }
      onAccountCreated(result.account);
      setCreateAccountOpen(false);
    });
  }

  function handleInlineCreateCategory() {
    const name = newCategoryName.trim();
    if (!name || !createCategoryFor) return;
    setNewCategoryError(false);
    startCreatingNewCategory(async () => {
      const result = await createCategoryFromSuggestion(
        name,
        createCategoryFor.type,
        newCategoryColor,
      );
      if (!result.ok) {
        setNewCategoryError(true);
        return;
      }
      onCategoryCreated(result.category, createCategoryFor.key);
      setCreateCategoryFor(null);
      setNewCategoryName("");
      setNewCategoryColor(categoryColors[0].value);
    });
  }

  return (
    <>
      <Card className="flex max-h-[calc(100dvh-14rem)] flex-col md:max-h-[calc(100dvh-11rem)]">
        <CardHeader>
          <CardTitle>Revisar importação</CardTitle>
          <CardDescription>{infoText}</CardDescription>
          <CardAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onReset}
              title="Usar outro arquivo"
              aria-label="Usar outro arquivo"
            >
              <RotateCcw className="size-4" />
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="flex min-h-0 flex-1 flex-col">
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col gap-5"
          >
            <input type="hidden" name="transactions" value={payload} />

            {analysisError && <p role="alert">{analysisError}</p>}

            {/* Banner banco detectado */}
            {bankAccountMatch === "found" ? (
              <div className="flex shrink-0 items-start gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-foreground">
                <Building2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  Banco detectado:{" "}
                  <span className="font-medium capitalize">
                    {bankDisplayName}
                  </span>
                  . Confira a conta sugerida.
                  {source === defaultSource && (
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        disabled={isImporting}
                        onChange={(e) => setConfirmed(e.target.checked)}
                      />
                      Confirmo a conta sugerida
                    </label>
                  )}
                </span>
              </div>
            ) : bankAccountMatch === "not-found" ||
              (!accounts.length && !cards.length) ? (
              <div className="flex shrink-0 items-start justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <Building2 className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {bankDisplayName && (
                      <span className="font-medium capitalize">
                        {bankDisplayName}.{" "}
                      </span>
                    )}
                    Selecione o destino ou crie uma conta.
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => setCreateAccountOpen(true)}
                >
                  <Plus className="size-4" />
                  Criar conta
                </Button>
              </div>
            ) : null}

            {/* Conta de destino + totais */}
            <div className="flex shrink-0 flex-col gap-3">
              <Field>
                <FieldLabel>Conta ou cartão de destino</FieldLabel>
                <TransactionSourceSelect
                  required
                  disabled={isImporting}
                  onChange={(value) => {
                    setSource(value);
                    setConfirmed(false);
                    setConflicts(null);
                    setDecisions({});
                    setAnalysisError("");
                  }}
                  accounts={accounts}
                  cards={cards}
                  defaultValue={defaultSource}
                />
              </Field>
              <div className="flex gap-4 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">Receitas</div>
                  <div className="font-semibold text-success">
                    {formatCurrency(incomeTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Despesas</div>
                  <div className="font-semibold text-destructive">
                    {formatCurrency(expenseTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">
                    Categorizadas
                  </div>
                  <div className="font-semibold">
                    {categorizedCount}/{rows.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Sugestões de novas categorias */}
            {categorySuggestions.length > 0 ? (
              <div className="shrink-0 rounded-3xl border border-border bg-muted/30 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="size-4 text-primary" />
                  Sugestões de novas categorias
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Crie categorias para classificar transações reconhecidas
                  automaticamente.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {categorySuggestions.map((suggestion) => (
                    <Button
                      key={`${suggestion.type}:${suggestion.name}`}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isCreatingCategory}
                      onClick={() =>
                        onCreateCategory(suggestion.name, suggestion.type)
                      }
                    >
                      <Plus className="size-4" />
                      {suggestion.name}
                      <span className="text-muted-foreground">
                        {categoryTypeLabels[suggestion.type]} ·{" "}
                        {suggestion.count}
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Lista de transações */}
            {rows.length === 0 ? (
              <div className="flex min-h-32 shrink-0 items-center justify-center rounded-3xl border border-dashed border-border bg-muted/30 px-4 text-center text-sm text-muted-foreground">
                Todas as transações foram removidas.
              </div>
            ) : (
              <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto rounded-3xl border border-border">
                {rows.map((row) => {
                  const isIncome = row.type === "income";

                  return (
                    <div key={row.key} className="px-4 py-3">
                      {/* Linha 1: descrição + botão remover */}
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">
                            {row.description}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{formatDate(row.date)}</span>
                            <span
                              className={cn(
                                "font-semibold tabular-nums",
                                isIncome ? "text-success" : "text-destructive",
                              )}
                            >
                              {isIncome ? "+" : "-"}
                              {formatCurrency(row.amount)}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Remover transação"
                          aria-label={`Remover ${row.description}`}
                          onClick={() => onRemove(row.key)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      {/* Linha 2: categoria (largura total) */}
                      <Select
                        value={row.category_id ?? "none"}
                        onValueChange={(value) => {
                          if (value === "__new__") {
                            const suggested = suggestCategoryName(
                              row.description,
                              row.type,
                            );
                            setCreateCategoryFor({
                              key: row.key,
                              type: row.type,
                            });
                            setNewCategoryName(suggested ?? "");
                            return;
                          }
                          onUpdateCategory(
                            row.key,
                            value === "none" ? null : value,
                          );
                        }}
                      >
                        <SelectTrigger className="mt-2 h-8 text-xs">
                          <SelectValue placeholder="Sem categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem categoria</SelectItem>
                          {categories
                            .filter((category) => category.type === row.type)
                            .map((category) => (
                              <SelectItem key={category.id} value={category.id}>
                                {category.name}
                              </SelectItem>
                            ))}
                          <SelectSeparator />
                          <SelectItem value="__new__" className="text-primary">
                            <span className="flex items-center gap-1.5">
                              <Plus className="size-3.5" />
                              Criar categoria
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            )}

            <Button
              type="submit"
              className="w-full shrink-0 sm:w-fit"
              disabled={!canImport || isImporting}
            >
              <UploadCloud className="size-4" />
              {uncertain
                ? "Repetir confirmação anterior"
                : `Importar ${rows.length} ${txLabel}`}
            </Button>
          </form>
        </CardContent>
      </Card>

      <AlertDialog
        open={conflicts !== null}
        onOpenChange={(open) => {
          if (!open) setConflicts(null);
        }}
      >
        <AlertDialogContent className="max-h-[92dvh] max-w-lg overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Conferir possíveis duplicatas</AlertDialogTitle>
            <AlertDialogDescription>
              Confira cada movimento antes de importar. Manter ambos adiciona um
              novo lançamento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {conflicts?.map(
            ({ key, imported, candidates, occurrence, total, identical }) => (
              <div
                key={key}
                className="grid min-w-0 gap-2 border-b pb-3 text-sm"
              >
                <strong className="break-words">
                  {imported.title} · {formatCurrency(imported.amount)}
                </strong>
                <span>
                  {formatDate(imported.date)} · ocorrência {occurrence} de{" "}
                  {total} no arquivo · {identical} com o mesmo título no
                  histórico
                </span>
                {identical > 0 && total > identical && occurrence === 1 && (
                  <span>
                    Se o extrato inclui os pagamentos anteriores, considere
                    adicionar apenas a diferença ({total - identical}).
                  </span>
                )}
                <ol className="list-inside list-decimal text-muted-foreground">
                  {candidates.map((c) => (
                    <li key={c.id} className="break-words">
                      {c.title} · {c.id.slice(0, 8)}
                    </li>
                  ))}
                </ol>
                <select
                  className="w-full min-w-0 rounded-md border bg-background p-2"
                  aria-label={`Decisão para ${imported.title}, ocorrência ${occurrence}`}
                  value={decisions[key] ?? ""}
                  onChange={(event) =>
                    setDecisions({ ...decisions, [key]: event.target.value })
                  }
                >
                  <option value="" disabled>
                    Escolha uma ação
                  </option>
                  <option value="skip">
                    Manter existente e ignorar esta linha
                  </option>
                  <option value="add">Manter ambos</option>
                  {!imported.external_id &&
                    candidates.map((c, i) => (
                      <option
                        key={c.id}
                        value={c.id}
                        disabled={Object.entries(decisions).some(
                          ([k, v]) => k !== key && v === c.id,
                        )}
                      >
                        Substituir {i + 1} · {c.title}
                      </option>
                    ))}
                </select>
              </div>
            ),
          )}
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              disabled={
                isImporting || conflicts?.some((c) => !decisions[c.key])
              }
              onClick={() => submitReview(decisions)}
            >
              Confirmar e importar
            </Button>
            {conflicts?.length === 1 &&
              conflicts[0].candidates.length === 1 &&
              !conflicts[0].imported.external_id &&
              !decisions[conflicts[0].key] && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    submitReview({
                      [conflicts[0].key]: conflicts[0].candidates[0].id,
                    })
                  }
                >
                  Substituir pelas importadas
                </Button>
              )}
            <AlertDialogCancel type="button">Cancelar</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de criação de conta para banco detectado */}
      <AlertDialog open={createAccountOpen} onOpenChange={setCreateAccountOpen}>
        <AlertDialogContent className="max-h-[92dvh] max-w-md overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Criar conta para {bankDisplayName}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Preencha os dados da conta. Informe o saldo anterior ao primeiro
              movimento que deseja incluir. Não use o resultado líquido do
              extrato.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form
            action={handleCreateAccount}
            className="flex flex-col gap-5 pt-1"
          >
            <FieldGroup className="gap-5">
              <BankPicker defaultBank={bankDisplayName} />

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Tipo</FieldLabel>
                  <Select name="type" defaultValue="checking">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {accountTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {accountTypeLabels[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="import-account-balance">
                    Saldo inicial
                  </FieldLabel>
                  <CurrencyInput
                    id="import-account-balance"
                    name="initial_balance"
                    allowNegative
                  />
                </Field>
                <Field>
                  <Opening />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="import-account-name">
                  Apelido{" "}
                  <span className="font-normal text-muted-foreground">
                    · opcional
                  </span>
                </FieldLabel>
                <Input
                  id="import-account-name"
                  name="name"
                  maxLength={80}
                  placeholder="Ex: conta principal, poupança…"
                />
              </Field>

              {createAccountError ? (
                <p className="text-sm text-destructive">
                  Não foi possível criar a conta. Verifique os campos e tente
                  novamente.
                </p>
              ) : null}
            </FieldGroup>

            <AlertDialogFooter>
              <AlertDialogCancel type="button">Cancelar</AlertDialogCancel>
              <Button type="submit" disabled={isCreatingAccount}>
                Criar e selecionar
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de criação de categoria inline */}
      <AlertDialog
        open={createCategoryFor !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreateCategoryFor(null);
            setNewCategoryName("");
            setNewCategoryColor(categoryColors[0].value);
            setNewCategoryError(false);
          }
        }}
      >
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Nova categoria</AlertDialogTitle>
            {createCategoryFor ? (
              <AlertDialogDescription>
                Tipo:{" "}
                <span className="font-medium text-foreground">
                  {categoryTypeLabels[createCategoryFor.type]}
                </span>
              </AlertDialogDescription>
            ) : null}
          </AlertDialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleInlineCreateCategory();
            }}
            className="flex flex-col gap-4 pt-1"
          >
            <Field>
              <FieldLabel htmlFor="inline-category-name">Nome</FieldLabel>
              <Input
                id="inline-category-name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Ex: Supermercado, Salário…"
                maxLength={60}
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel>Cor</FieldLabel>
              <Select
                value={newCategoryColor}
                onValueChange={setNewCategoryColor}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryColors.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: c.value }}
                        />
                        {c.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {newCategoryError ? (
              <p className="text-sm text-destructive">
                Não foi possível criar a categoria.
              </p>
            ) : null}
            <AlertDialogFooter>
              <AlertDialogCancel type="button">Cancelar</AlertDialogCancel>
              <Button
                type="submit"
                disabled={isCreatingNewCategory || !newCategoryName.trim()}
              >
                Criar e aplicar
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
