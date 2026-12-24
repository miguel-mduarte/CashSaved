export type Movement = {
  key: string;
  date: string;
  title: string;
  type: "expense" | "income";
  amount: number;
  external_id: string | null;
};

export type Candidate = Omit<Movement, "key"> & {
  id: string;
  version: string;
  origin: string | null;
  same_destination: boolean;
};

export type Conflict = {
  key: string;
  imported: Movement;
  candidates: Candidate[];
  occurrence: number;
  total: number;
  identical: number;
};

const group = (r: Omit<Movement, "key">) =>
  [r.date, r.type, r.amount].join("|");
const title = (r: Omit<Movement, "key">) => r.title.trim().toLowerCase();
const exact = (r: Movement) => group(r) + "|" + title(r);

export function reviewRows(
  rows: Movement[],
  matches: Candidate[],
  source: string,
) {
  const byId = new Map<string, Candidate>();
  const groups = new Map<string, Candidate[]>();
  for (const match of matches) {
    if (match.external_id && (!match.origin || match.origin === source)) {
      byId.set(match.external_id, match);
    }
    if (!match.same_destination) continue;
    const key = group(match);
    const list = groups.get(key) ?? [];
    list.push(match);
    groups.set(key, list);
  }
  const conflicts: Conflict[] = [];
  const seen = new Map<string, number>();
  const totals = new Map<string, number>();
  const ids = new Map<string, number>();
  for (const row of rows)
    totals.set(exact(row), (totals.get(exact(row)) ?? 0) + 1);
  let pairs = 0;
  for (const [i, row] of rows.entries()) {
    if (row.external_id) {
      const first = ids.get(row.external_id);
      if (first !== undefined)
        return {
          message: `As linhas ${first} e ${i + 1} têm o mesmo identificador bancário. Confira as duas e remova a repetição.`,
        };
      ids.set(row.external_id, i + 1);
      const prior = byId.get(row.external_id);
      if (prior) {
        if (
          !prior.origin ||
          group(row) !== group(prior) ||
          row.title !== prior.title
        )
          return {
            message: `Linha ${i + 1} com identificador já usado e dados diferentes ou origem incerta. Confira o histórico antes de continuar.`,
          };
        continue;
      }
    }
    // IDs distintos da mesma instituição identificam operações independentes.
    const candidates = (groups.get(group(row)) ?? []).filter(
      (c) => !row.external_id || !c.external_id,
    );
    if (!candidates.length) continue;
    pairs += candidates.length;
    if (pairs > 5000)
      return {
        message:
          "Há muitas combinações para revisar. Selecione um período menor.",
      };
    const key = exact(row);
    const occurrence = (seen.get(key) ?? 0) + 1;
    seen.set(key, occurrence);
    conflicts.push({
      key: row.key,
      imported: row,
      candidates,
      occurrence,
      total: totals.get(key)!,
      identical: candidates.filter((c) => title(c) === title(row)).length,
    });
  }
  return { conflicts };
}
