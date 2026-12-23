// Limites da coluna original numeric(12,2). Validar o decimal antes de Number.
export const maxMoney = 9_999_999_999.99;

export function parseMoney(
  raw: unknown,
  { allowNegative = false }: { allowNegative?: boolean } = {}
): number | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const text = String(raw).trim().replace(",", ".");
  if (!/^[+-]?\d+(?:\.\d{1,2}0*)?$/.test(text)) return null;
  const value = Number(text);
  if (Math.abs(value) > maxMoney || (!allowNegative && value < 0)) return null;
  return value;
}

export function positiveMoney(raw: unknown) {
  const amount = parseMoney(raw);
  return amount !== null && amount > 0 ? amount : null;
}

// Para valores já validados e totais. Falhar se a conversão perder centavos.
export function cents(amount: number | string) {
  const value = Number(amount);
  const result = Math.round(value * 100);
  if (!Number.isSafeInteger(result) || result / 100 !== value) {
    throw new RangeError("Valor sem representação exata em centavos.");
  }
  return result;
}

export function reais(value: number) {
  if (cents(value / 100) !== value)
    throw new RangeError("Total fora do limite.");
  return value / 100;
}

export function sumMoney(values: (number | string)[]) {
  return reais(
    values.reduce<number>((total, value) => {
      const next = total + cents(value);
      if (!Number.isSafeInteger(next))
        throw new RangeError("Total fora do limite.");
      return next;
    }, 0)
  );
}
