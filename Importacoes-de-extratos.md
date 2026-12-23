> Planejamento histórico. Veja [estado implementado](DOCUMENTACAO.md) e [prioridades atuais](docs/backlog.md).

# Guia de Implementação — Importação Inteligente de Extratos (CashSaved)

## Objetivo

Permitir que o usuário importe extratos bancários e tenha suas transações cadastradas automaticamente, reduzindo esforço manual e acelerando a adoção do produto.

---

# Visão Geral do Fluxo

```text
Upload do Extrato
        ↓
Detecção do formato
        ↓
Parser do banco
        ↓
Normalização dos dados
        ↓
Sugestão de categorias
        ↓
Detecção de recorrências
        ↓
Tela de revisão
        ↓
Importação para o banco
        ↓
Primeiros insights financeiros
```

---

# Fase 1 — Estrutura Base

## Criar tipo interno único

```ts
export type ImportedTransaction = {
  date: string
  description: string
  amount: number
  type: "income" | "expense"
}
```

Todos os parsers devem retornar esse formato.

---

## Estrutura de pastas

```text
src/
├── actions/
│   └── imports.ts

├── lib/
│   └── imports/
│       ├── detect-bank.ts
│       ├── normalize.ts
│       ├── parse-csv.ts
│       ├── parse-ofx.ts
│       └── parsers/
│           ├── nubank.ts
│           ├── inter.ts
│           └── itau.ts

├── types/
│   └── import.ts
```

---

# Fase 2 — Upload de Arquivos

## Nova página

```text
/dashboard/import
```

### Interface

* Drag and Drop
* Seleção de arquivo
* CSV
* OFX

### MVP

Suportar inicialmente:

* CSV Nubank
* OFX

---

# Fase 3 — Parser de Extratos

## CSV

Criar parser específico para cada banco.

Exemplo:

```text
parsers/nubank.ts
```

Responsável por converter o CSV do Nubank para o formato interno.

---

## OFX

Criar parser genérico.

Vantagens:

* Padronizado
* Compatível com diversos bancos
* Menor manutenção

---

# Fase 4 — Normalização

Converter qualquer formato importado para:

```ts
ImportedTransaction
```

Exemplo:

```ts
{
  date: "2026-06-01",
  description: "IFOOD",
  amount: 89.90,
  type: "expense"
}
```

---

# Fase 5 — Categorização Automática

## MVP

Baseado em regras simples.

```ts
const CATEGORY_RULES = {
  IFOOD: "Alimentação",
  UBER: "Transporte",
  NETFLIX: "Entretenimento",
  SPOTIFY: "Entretenimento",
  SHEIN: "Compras"
}
```

---

## Objetivo

Reduzir o trabalho manual do usuário.

---

# Fase 6 — Detecção de Recorrências

Analisar descrições repetidas.

Exemplo:

```text
NETFLIX
01/04
01/05
01/06
```

↓

```text
Possível assinatura mensal detectada
```

---

## Tipos de recorrência

* Assinaturas
* Mensalidades
* Seguros
* Streaming
* Academia

---

# Fase 7 — Tela de Revisão

## Não importar automaticamente

Antes de salvar:

```text
Importamos 1.248 transações
```

---

## Confirmar categorias

```text
IFOOD → Alimentação

[Confirmar]
[Alterar]
```

---

## Confirmar recorrências

```text
Netflix parece ser uma assinatura mensal.

[Sim]
[Não]
```

---

# Fase 8 — Importação em Lote

## Server Action

```text
src/actions/imports.ts
```

Funções:

```ts
createImportedTransactions()
```

---

## Inserção

Salvar todas as transações já revisadas.

---

# Fase 9 — Insights Imediatos

Após a importação:

```text
Analisamos 1.248 transações
```

Mostrar:

* 6 assinaturas detectadas
* 3 gastos recorrentes
* aumento de 27% em delivery
* categoria com maior gasto
* mês com maior despesa

---

# Integração com Onboarding

## Opção 1 — Início Rápido

Tempo estimado:

```text
~5 minutos
```

Manual.

---

## Opção 2 — Importar Extratos

Tempo estimado:

```text
~10–15 minutos
```

Recomendado.

---

## Opção 3 — Configuração Completa

Tempo estimado:

```text
~20–30 minutos
```

Usuários avançados.

---

# Roadmap

## MVP

### V1

* CSV Nubank
* OFX
* Importação
* Revisão
* Categorização simples

---

### V2

* Inter
* Itaú
* Santander
* Melhorias de categorização

---

### V3

* Detecção de recorrências
* Assinaturas automáticas

---

### V4

* Insights financeiros
* Leak Detection

---

### V5

* Forecast financeiro
* Parcelamento inteligente
* Planejamento de compras

---

# Resultado Esperado

O usuário deve sentir:

```text
"Não precisei cadastrar tudo manualmente."
```

e depois:

```text
"O CashSaved já entendeu minha vida financeira."
```

Esse é o primeiro passo para evoluir o produto de um gestor financeiro para um assistente financeiro inteligente.
