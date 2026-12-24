import { businessDay } from "@/lib/civil-date";

export function Opening({ date }: { date?: string | null }) {
  return (
    <div className="grid gap-2 text-sm">
      <label>
        Data de abertura do saldo
        <input
          className="mt-1 block rounded-md border bg-background p-2"
          type="date"
          name="opening_date"
          max={businessDay()}
          defaultValue={date ?? ""}
          required
        />
      </label>
      <label className="flex items-start gap-2">
        <input className="mt-1" type="checkbox" required name="confirmed" />
        Confirmo o saldo antes dos lançamentos desse dia, inclusive se for zero.
        Movimentos anteriores ficam fora do cálculo.
      </label>
    </div>
  );
}
