"use client"
import { maxMoney } from "@/lib/money"

import * as React from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type CurrencyInputProps = {
  id?: string
  // Quando informado, envia o valor numérico (ex: "1234.56") via input oculto.
  name?: string
  // Valor inicial em reais (número ou string numérica).
  defaultValue?: number | string
  onValueChange?: (value: number) => void
  // Permite valores negativos (ex: saldo inicial de conta). Tecle "-" para alternar.
  allowNegative?: boolean
  disabled?: boolean
  className?: string
  "aria-label"?: string
  "aria-labelledby"?: string
}

const formatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function centsFromValue(value: number | string | undefined) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  return Math.round(Math.abs(numeric) * 100)
}

/**
 * Campo monetário no estilo "caixa eletrônico": começa em 0,00 e cada dígito
 * digitado ocupa o lugar à direita, mantendo sempre a vírgula com duas casas.
 * O valor visível é formatado em pt-BR; o valor submetido é numérico com ponto
 * decimal (compatível com `Number(value.replace(",", "."))` nas Server Actions).
 */
export function CurrencyInput({
  id,
  name,
  defaultValue = 0,
  onValueChange,
  allowNegative = false,
  disabled,
  className,
  ...aria
}: CurrencyInputProps) {
  const [cents, setCents] = React.useState(() => centsFromValue(defaultValue))
  const [negative, setNegative] = React.useState(
    () => allowNegative && Number(defaultValue) < 0
  )
  const ref = React.useRef<HTMLInputElement>(null)

  // O sinal só vale quando há valor digitado, evitando exibir "-0,00".
  const sign = negative && cents > 0 ? -1 : 1
  const signed = (sign * cents) / 100
  const display = formatter.format(signed)
  const submitValue = signed.toFixed(2)

  function moveCaretToEnd() {
    const el = ref.current

    if (!el) {
      return
    }

    requestAnimationFrame(() => {
      const end = el.value.length
      el.setSelectionRange(end, end)
    })
  }

  function emit(nextCents: number, nextNegative: boolean) {
    setCents(nextCents)
    setNegative(nextNegative)
    onValueChange?.(((nextNegative ? -1 : 1) * nextCents) / 100)
  }

  // Mantém o cursor sempre no fim para que os dígitos entrem pela direita.
  React.useEffect(() => {
    if (ref.current && document.activeElement === ref.current) {
      moveCaretToEnd()
    }
  }, [display])

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 15)
    emit(digits ? parseInt(digits, 10) : 0, negative)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (allowNegative && (event.key === "-" || event.key === "+")) {
      event.preventDefault()
      emit(cents, event.key === "-")
    }
  }

  return (
    <div className="relative">
      {name ? (
        <input type="hidden" name={name} value={submitValue} readOnly />
      ) : null}
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        R$
      </span>
      <Input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        disabled={disabled}
        aria-invalid={Math.abs(signed) > maxMoney}
        value={display}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={moveCaretToEnd}
        onClick={moveCaretToEnd}
        className={cn("pl-9 text-right tabular-nums", className)}
        {...aria}
      />
      {Math.abs(signed) > maxMoney && (
        <span role="alert" className="text-sm text-destructive">Valor máximo de R$ 9.999.999.999,99.</span>
      )}
    </div>
  )
}
