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
  required?: boolean;
  disabled?: boolean;
  onChange?: (value: string) => void;
};

export function TransactionSourceSelect({
  accounts,
  cards,
  defaultValue,
  required = false,
  disabled,
  onChange,
}: TransactionSourceSelectProps) {
  return (
    <Select name="source" required={required} disabled={disabled}
      defaultValue={defaultValue ?? (required ? "" : "none")} onValueChange={onChange}>
      <SelectTrigger aria-label={required ? "Conta ou cartão de destino" : "Origem"}>
        <SelectValue placeholder={required ? "Selecione o destino" : "Sem vínculo"} />
      </SelectTrigger>
      <SelectContent>
        {!required && <SelectItem value="none">Sem vínculo</SelectItem>}

        {accounts.length > 0 ? (
          <SelectGroup>
            <SelectLabel>Contas</SelectLabel>
            {accounts.map((account) => (
              <SelectItem key={account.id} value={`account:${account.id}`}>
                <span className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center rounded-2xl px-2 py-0.5 text-[10px] font-medium"
                    style={
                      account.color
                        ? {
                            backgroundColor: account.color,
                            color: "#ffffff",
                          }
                        : {
                            backgroundColor: "var(--muted)",
                            color: "var(--muted-foreground)",
                          }
                    }
                  >
                    {account.bank ?? account.name}
                  </span>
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
                    className="inline-flex items-center rounded-2xl px-2 py-0.5 text-[10px] font-medium"
                    style={
                      card.color
                        ? {
                            backgroundColor: card.color,
                            color: "#ffffff",
                          }
                        : {
                            backgroundColor: "var(--muted)",
                            color: "var(--muted-foreground)",
                          }
                    }
                  >
                    {card.bank ?? card.name}
                  </span>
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
