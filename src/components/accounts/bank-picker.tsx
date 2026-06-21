"use client";

import { useState } from "react";
import { AccountColorSelect } from "@/components/accounts/account-color-select";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { KNOWN_BANKS } from "@/lib/banks";

type BankPickerProps = {
  defaultBank?: string;
  defaultColor?: string | null;
};

export function BankPicker({ defaultBank = "", defaultColor }: BankPickerProps) {
  const [bank, setBank] = useState(defaultBank);
  const [colorKey, setColorKey] = useState(0);
  const [suggestedColor, setSuggestedColor] = useState<string | null>(
    defaultColor ?? null
  );

  function pickBank(name: string, color: string) {
    setBank(name);
    setSuggestedColor(color);
    setColorKey((k) => k + 1);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {KNOWN_BANKS.map((b) => {
          const isActive = bank === b.name;
          return (
            <Button
              key={b.name}
              type="button"
              variant={isActive ? "default" : "outline"}
              size="xs"
              onClick={() => pickBank(b.name, b.color)}
              className="rounded-2xl"
              style={
                isActive
                  ? { backgroundColor: b.color, borderColor: b.color }
                  : undefined
              }
            >
              <span
                className="size-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: isActive
                    ? "rgba(255,255,255,0.75)"
                    : b.color,
                }}
              />
              {b.name}
            </Button>
          );
        })}
      </div>

      <Field>
        <FieldLabel htmlFor="account-bank">Banco</FieldLabel>
        <Input
          id="account-bank"
          name="bank"
          maxLength={80}
          placeholder="Ex: Nubank"
          value={bank}
          onChange={(e) => {
            setBank(e.target.value);
            // Se o usuário digitar manualmente, deseleciona o banco pré-definido
            const matched = KNOWN_BANKS.find(
              (b) => b.name.toLowerCase() === e.target.value.toLowerCase()
            );
            if (matched) {
              setSuggestedColor(matched.color);
              setColorKey((k) => k + 1);
            }
          }}
        />
      </Field>

      <Field>
        <FieldLabel>Cor</FieldLabel>
        <AccountColorSelect
          key={colorKey}
          defaultValue={suggestedColor}
        />
      </Field>
    </div>
  );
}
