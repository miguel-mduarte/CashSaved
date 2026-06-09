import Link from "next/link";
import { Filter, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TransactionFilterType } from "@/types/transaction";

type TransactionFiltersProps = {
  type: TransactionFilterType;
  from: string;
  to: string;
};

export function TransactionFilters({ type, from, to }: TransactionFiltersProps) {
  const resetKey = `${type}-${from}-${to}`;

  return (
    <Card size="sm">
      <CardContent>
        <form
          key={resetKey}
          method="get"
          className="grid gap-4 md:grid-cols-[minmax(160px,1fr)_minmax(140px,1fr)_minmax(140px,1fr)_auto_auto]"
        >
          <Field>
            <FieldLabel htmlFor="type">Tipo</FieldLabel>
            <Select name="type" defaultValue={type}>
              <SelectTrigger id="type">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="income">Receitas</SelectItem>
                <SelectItem value="expense">Despesas</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="from">De</FieldLabel>
            <DatePicker
              id="from"
              name="from"
              defaultValue={from}
              placeholder="Data inicial"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="to">Até</FieldLabel>
            <DatePicker
              id="to"
              name="to"
              defaultValue={to}
              placeholder="Data final"
            />
          </Field>

          <div className="flex items-end">
            <Button type="submit" className="w-full">
              <Filter className="size-4" />
              Filtrar
            </Button>
          </div>

          <div className="flex items-end">
            <Button asChild variant="outline" className="w-full">
              <Link href="/dashboard/transactions" replace>
                <RotateCcw className="size-4" />
                Limpar
              </Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
