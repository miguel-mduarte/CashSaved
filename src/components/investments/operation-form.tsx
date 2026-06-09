"use client";

import { useState } from "react";
import { ArrowLeftRight, Plus } from "lucide-react";
import { createInvestmentOperation } from "@/actions/investments";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toDateValue } from "@/lib/financial-metrics";
import { ASSET_TYPES, type Portfolio } from "@/types/investment";

const assetTypeLabels: Record<(typeof ASSET_TYPES)[number], string> = {
  stock: "Ação",
  etf: "ETF",
  fii: "FII",
  crypto: "Cripto",
  fixed_income: "Renda fixa",
  other: "Outro",
};

export function OperationForm({ portfolios }: { portfolios: Portfolio[] }) {
  const [type, setType] = useState("buy");
  const isDividend = type === "dividend";
  const disabled = portfolios.length === 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Nova operação</CardTitle>
        <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ArrowLeftRight className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        {disabled ? (
          <div className="rounded-3xl border border-dashed border-border bg-muted/30 px-4 py-6 text-center text-sm text-muted-foreground">
            Crie uma carteira antes de registrar operações.
          </div>
        ) : (
          <form action={createInvestmentOperation}>
            <FieldGroup className="gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Carteira</FieldLabel>
                  <Select
                    name="portfolio_id"
                    defaultValue={
                      portfolios.find((portfolio) => portfolio.is_default)?.id ??
                      portfolios[0].id
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Carteira" />
                    </SelectTrigger>
                    <SelectContent>
                      {portfolios.map((portfolio) => (
                        <SelectItem key={portfolio.id} value={portfolio.id}>
                          {portfolio.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel>Operação</FieldLabel>
                  <Select name="type" value={type} onValueChange={setType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="buy">Comprar</SelectItem>
                      <SelectItem value="sell">Vender</SelectItem>
                      <SelectItem value="dividend">Dividendo</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="asset-symbol">Código</FieldLabel>
                  <Input
                    id="asset-symbol"
                    name="symbol"
                    maxLength={20}
                    placeholder="Ex: PETR4"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="asset-name">Nome do ativo</FieldLabel>
                  <Input
                    id="asset-name"
                    name="asset_name"
                    placeholder="Ex: Petrobras"
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Tipo de ativo</FieldLabel>
                  <Select name="asset_type" defaultValue="stock">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ASSET_TYPES.map((assetType) => (
                        <SelectItem key={assetType} value={assetType}>
                          {assetTypeLabels[assetType]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="asset-market">Mercado</FieldLabel>
                  <Input
                    id="asset-market"
                    name="market"
                    defaultValue="B3"
                    maxLength={20}
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {!isDividend ? (
                  <Field>
                    <FieldLabel htmlFor="operation-quantity">
                      Quantidade
                    </FieldLabel>
                    <Input
                      id="operation-quantity"
                      name="quantity"
                      type="number"
                      min="0.00000001"
                      step="0.00000001"
                      required
                    />
                  </Field>
                ) : null}
                <Field>
                  <FieldLabel htmlFor="operation-price">
                    {isDividend ? "Valor recebido" : "Preço unitário"}
                  </FieldLabel>
                  <Input
                    id="operation-price"
                    name="price"
                    type="number"
                    min="0.00000001"
                    step="0.00000001"
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="operation-fees">Taxas</FieldLabel>
                  <Input
                    id="operation-fees"
                    name="fees"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue="0"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="operation-date">Data</FieldLabel>
                  <DatePicker
                    id="operation-date"
                    name="transaction_date"
                    defaultValue={toDateValue(new Date())}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="operation-notes">Observações</FieldLabel>
                <Textarea
                  id="operation-notes"
                  name="notes"
                  rows={3}
                  placeholder="Detalhes opcionais"
                />
              </Field>

              <Button type="submit" className="w-full sm:w-fit">
                <Plus className="size-4" />
                Registrar operação
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
