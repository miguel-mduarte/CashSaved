import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Account, CreditCard } from "@/types/account";

type TransactionSourceSelectProps = {
  accounts: Account[];
  cards: CreditCard[];
  defaultValue?: string;
};

export function TransactionSourceSelect({
  accounts,
  cards,
  defaultValue,
}: TransactionSourceSelectProps) {
  return (
    <Select name="source" defaultValue={defaultValue ?? "none"}>
      <SelectTrigger>
        <SelectValue placeholder="Sem vínculo" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Sem vínculo</SelectItem>

        {accounts.length > 0 ? (
          <SelectGroup>
            <SelectLabel>Contas</SelectLabel>
            {accounts.map((account) => (
              <SelectItem key={account.id} value={`account:${account.id}`}>
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{
                      backgroundColor:
                        account.color ?? "var(--muted-foreground)",
                    }}
                  />
                  {account.name}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ) : null}

        {cards.length > 0 ? (
          <SelectGroup>
            <SelectLabel>Cartões</SelectLabel>
            {cards.map((card) => (
              <SelectItem key={card.id} value={`card:${card.id}`}>
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{
                      backgroundColor: card.color ?? "var(--muted-foreground)",
                    }}
                  />
                  {card.name}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ) : null}
      </SelectContent>
    </Select>
  );
}
