// Categorização automática de transações importadas.
// Ordem de preferência: (1) aprendizado do histórico do usuário,
// (2) regras estáticas por palavra-chave. Sempre devolve o id de uma
// categoria que o usuário realmente possui (ou null).

import type { CategoryType } from "@/types/category";

type CategoryRule = {
  pattern: RegExp;
  category: string;
  type: CategoryType;
};

export const CATEGORY_RULES: CategoryRule[] = [
  // Entradas (income)
  { pattern: /salario|holerite|remuneracao|pagamento de salario|folha/, category: "Salário", type: "income" },
  { pattern: /bolsa|auxilio|estagio|estipendio|pensao|aposentadoria|inss|beneficio/, category: "Bolsa", type: "income" },
  { pattern: /rendimento|dividendo|juros|cashback|restituicao|reembolso|resgate/, category: "Rendimentos", type: "income" },
  // Saídas (expense)
  { pattern: /ifood|rappi|uber\s*eats|zedelivery|aiqfome/, category: "Alimentação", type: "expense" },
  { pattern: /restaurante|lanchonete|padaria|pizzaria|burger|mcdonald|bk\b|subway/, category: "Alimentação", type: "expense" },
  { pattern: /super\s*mercado|supermercado|mercado|atacad|hortifruti|carrefour|assai|pao de acucar/, category: "Mercado", type: "expense" },
  { pattern: /uber|99\b|99pop|cabify|blablacar|metro|brt|bilhete unico/, category: "Transporte", type: "expense" },
  { pattern: /posto|combust|ipiranga|shell|petrobras|gasolina|estacionamento|sem parar|conectcar/, category: "Transporte", type: "expense" },
  { pattern: /netflix|spotify|disney|hbo|max\b|prime\s*video|youtube\s*premium|deezer|globoplay|paramount/, category: "Entretenimento", type: "expense" },
  { pattern: /cinema|ingresso|steam|playstation|xbox|nintendo/, category: "Entretenimento", type: "expense" },
  { pattern: /shein|shopee|aliexpress|amazon|mercado\s*livre|magalu|magazine\s*luiza|americanas|renner|riachuelo/, category: "Compras", type: "expense" },
  { pattern: /farmacia|drogaria|drogasil|raia|pacheco|hospital|clinica|laboratorio|consulta/, category: "Saúde", type: "expense" },
  { pattern: /academia|smartfit|gympass|totalpass|wellhub/, category: "Saúde", type: "expense" },
  { pattern: /enel|cemig|light|copel|energia|sabesp|comgas|agua|saneamento/, category: "Moradia", type: "expense" },
  { pattern: /aluguel|condominio|imobiliaria/, category: "Moradia", type: "expense" },
  { pattern: /vivo|claro|tim\b|oi\b|internet|telefonia|net\b/, category: "Contas", type: "expense" },
  { pattern: /escola|faculdade|universidade|curso|mensalidade|udemy|alura/, category: "Educação", type: "expense" },
];

const NOISE_PREFIXES = [
  "compra no debito",
  "compra no credito",
  "compra com cartao",
  "compra cartao",
  "compra",
  "pagamento efetuado",
  "pagamento de boleto",
  "pagamento",
  "pix enviado",
  "pix recebido",
  "pix",
  "ted",
  "doc",
  "transferencia enviada",
  "transferencia recebida",
  "transferencia",
  "debito automatico",
  "saque",
  "tarifa",
  "cred digital boleto",
  "credito liberado",
];

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

// Remove ruído bancário e reduz a descrição ao "miolo" (o estabelecimento/contraparte).
export function cleanDescription(text: string): string {
  let value = normalizeText(text);

  // Remove identificadores de contraparte do tipo "cp :12345-".
  value = value.replace(/cp\s*:\s*\d+\s*-?/g, " ");
  // Remove números e códigos isolados.
  value = value.replace(/\b\d[\d./-]*\b/g, " ");
  // Mantém apenas letras e espaços.
  value = value.replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();

  // Remove prefixos de ruído repetidamente (ex: "pix enviado ...").
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of NOISE_PREFIXES) {
      if (value === prefix) {
        value = "";
        changed = true;
        break;
      }
      if (value.startsWith(`${prefix} `)) {
        value = value.slice(prefix.length + 1);
        changed = true;
        break;
      }
    }
  }

  return value.trim();
}

export function suggestCategoryName(
  description: string,
  type: CategoryType
): string | null {
  const cleaned = cleanDescription(description);
  const haystack = cleaned || normalizeText(description);

  for (const rule of CATEGORY_RULES) {
    if (rule.type === type && rule.pattern.test(haystack)) {
      return rule.category;
    }
  }

  return null;
}

// Indexa o histórico categorizado do usuário: descrição limpa -> categoria mais usada.
export function buildCategoryLearning(
  history: { title: string; category_id: string | null }[]
): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();

  for (const item of history) {
    if (!item.category_id) {
      continue;
    }

    const key = cleanDescription(item.title);

    if (key.length < 3) {
      continue;
    }

    const inner = counts.get(key) ?? new Map<string, number>();
    inner.set(item.category_id, (inner.get(item.category_id) ?? 0) + 1);
    counts.set(key, inner);
  }

  const learned = new Map<string, string>();

  for (const [key, inner] of counts) {
    let best: string | null = null;
    let bestCount = 0;

    for (const [categoryId, count] of inner) {
      if (count > bestCount) {
        best = categoryId;
        bestCount = count;
      }
    }

    if (best) {
      learned.set(key, best);
    }
  }

  return learned;
}

export function suggestCategoryId(
  description: string,
  type: CategoryType,
  categories: { id: string; name: string; type: CategoryType }[],
  learned?: Map<string, string>
): string | null {
  // Só considera categorias do mesmo tipo (entrada/saída) da transação.
  const typed = categories.filter((category) => category.type === type);
  const validIds = new Set(typed.map((category) => category.id));
  const key = cleanDescription(description);

  // 1) Aprendizado do histórico do próprio usuário.
  if (learned && key.length >= 3) {
    const exact = learned.get(key);

    if (exact && validIds.has(exact)) {
      return exact;
    }

    for (const [learnedKey, categoryId] of learned) {
      if (
        learnedKey.length >= 4 &&
        validIds.has(categoryId) &&
        key.includes(learnedKey)
      ) {
        return categoryId;
      }
    }
  }

  // 2) Regras estáticas, casadas com uma categoria existente do mesmo tipo.
  const suggestedName = suggestCategoryName(description, type);

  if (!suggestedName) {
    return null;
  }

  const target = normalizeText(suggestedName);
  const match = typed.find(
    (category) => normalizeText(category.name) === target
  );

  return match?.id ?? null;
}
