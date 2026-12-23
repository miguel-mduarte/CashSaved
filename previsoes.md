> Planejamento histórico. Veja [estado implementado](DOCUMENTACAO.md) e [prioridades atuais](docs/backlog.md).

# Guia de Implementação — Sistema de Previsões Financeiras (CashSaved)

## Objetivo

Transformar o CashSaved de um gestor financeiro em um assistente de decisão financeira capaz de prever impactos futuros, alertar riscos e recomendar o melhor momento para compras e parcelamentos.

---

# Visão Geral do Fluxo

```text
Transações
        +
Receitas
        +
Assinaturas
        +
Parcelamentos
        ↓
Motor de Previsão
        ↓
Projeção dos próximos meses
        ↓
Análise de risco
        ↓
Recomendações
        ↓
Insights para o usuário
```

---

# Problema que Resolve

A maioria das pessoas sabe:

```text
Quanto tem hoje
```

Mas não sabe:

```text
Quanto terá daqui a 3 meses
```

Nem:

```text
Se uma compra hoje vai causar problemas depois
```

---

# Objetivo do Forecast Engine

Responder perguntas como:

```text
Posso comprar isso?
```

```text
Qual o melhor parcelamento?
```

```text
Qual o melhor mês para comprar?
```

```text
Qual será meu saldo em setembro?
```

```text
Tenho algum mês financeiramente perigoso?
```

---

# Fase 1 — Estrutura de Dados

## Nova tabela

```text
financial_events
```

Representa qualquer compromisso futuro.

---

## Exemplos

### Salário

```text
+2500
todo dia 05
```

---

### Netflix

```text
-39,90
todo dia 15
```

---

### Parcela Notebook

```text
-300
até dezembro
```

---

### Seguro

```text
-1500
todo março
```

---

## Campos sugeridos

```ts
type FinancialEvent = {
  id: string

  userId: string

  title: string

  amount: number

  type: "income" | "expense"

  recurrence:
    | "once"
    | "monthly"
    | "yearly"

  startDate: string
  endDate?: string
}
```

---

# Fase 2 — Motor de Projeção

## Objetivo

Simular o fluxo financeiro futuro.

---

## Exemplo

Hoje:

```text
Julho
```

---

Sistema gera:

```text
Agosto
Setembro
Outubro
Novembro
Dezembro
```

---

## Para cada mês calcula

```text
Receitas
-
Despesas
=
Saldo Previsto
```

---

## Resultado

```text
Agosto: +700
Setembro: +200
Outubro: -300
Novembro: +500
```

---

# Fase 3 — Timeline Financeira

Nova seção:

```text
/dashboard/forecast
```

---

## Exibir

```text
Agosto     ████████
Setembro   ████
Outubro    █
Novembro   ██████
```

---

## Cores

Verde:

```text
mês saudável
```

---

Amarelo:

```text
atenção
```

---

Vermelho:

```text
risco financeiro
```

---

# Fase 4 — Comprometimento da Renda

## Métrica principal

Calcular:

```text
Despesas Fixas
/
Receita Prevista
```

---

## Exemplo

```text
Receita: 2500
```

```text
Despesas: 1800
```

↓

```text
72%
comprometido
```

---

## Faixas

```text
0-50%
Saudável
```

```text
50-75%
Atenção
```

```text
75-90%
Alto risco
```

```text
90%+
Crítico
```

---

# Fase 5 — Parcelamento Inteligente

## Feature principal

Usuário informa:

```text
Produto
Valor
```

---

## Exemplo

```text
Notebook
R$ 3000
```

---

Sistema simula:

```text
3x
6x
10x
12x
```

---

## Resultado

```text
6x
Recomendado
```

---

```text
12x
Compromete dezembro
```

---

## Critérios

Considerar:

* salário
* parcelas atuais
* assinaturas
* despesas recorrentes
* metas financeiras

---

# Fase 6 — Melhor Mês para Comprar

## Simulação temporal

Usuário deseja comprar:

```text
PS5
```

---

Sistema testa:

```text
Comprar agora
```

```text
Comprar em outubro
```

```text
Comprar em novembro
```

---

## Retorno

```text
Novembro é o mês mais seguro.
```

---

## Justificativa

```text
Você terá 38% mais margem livre.
```

---

# Fase 7 — Alertas Financeiros

## Detectar meses críticos

Exemplo:

```text
Janeiro
IPVA
Seguro
Material escolar
```

↓

```text
Comprometimento previsto:
94%
```

---

## Gerar alerta

```text
Janeiro pode ficar negativo.
```

---

## Sugestões

```text
Criar reserva
```

```text
Antecipar pagamento
```

```text
Reduzir parcelamentos
```

---

# Fase 8 — Memória Financeira

## Detectar padrões anuais

Exemplos:

```text
Seguro
```

```text
IPVA
```

```text
Domínio
```

```text
Hospedagem
```

---

## Perguntas automáticas

```text
Essa assinatura ainda existe?
```

---

```text
Esse gasto anual costuma acontecer em dezembro.
```

---

# Fase 9 — Insights Proativos

Objetivo:

Não esperar o usuário perguntar.

---

## Exemplos

```text
Sua margem livre cairá abaixo de 20% em setembro.
```

---

```text
Você possui 3 parcelas terminando no próximo mês.
```

---

```text
Outubro será seu melhor mês financeiro dos próximos 6 meses.
```

---

```text
Adiar esta compra por 30 dias reduziria o risco financeiro em 42%.
```

---

# Integração com Importação de Extratos

A importação alimenta o forecast.

---

## Detectar automaticamente

* assinaturas
* gastos recorrentes
* salários
* contas fixas

---

## Criar eventos automaticamente

```text
Spotify
→ recorrência mensal
```

---

```text
Salário
→ receita recorrente
```

---

```text
Seguro
→ recorrência anual
```

---

# Roadmap

## V1 — Forecast Básico

* receitas recorrentes
* despesas recorrentes
* projeção mensal
* timeline financeira

---

## V2 — Comprometimento da Renda

* cálculo de risco
* meses críticos
* alertas

---

## V3 — Parcelamento Inteligente

* simulador
* recomendações

---

## V4 — Melhor Momento de Compra

* análise temporal
* ranking de meses

---

## V5 — Memória Financeira

* detecção automática
* perguntas inteligentes

---

## V6 — Assistente Financeiro

* recomendações personalizadas
* alertas proativos
* análise comportamental

---

# Resultado Esperado

O usuário não deve sentir:

```text
"Estou registrando gastos."
```

Ele deve sentir:

```text
"Estou recebendo orientação financeira."
```

E o principal insight do produto:

```text
O CashSaved não mostra apenas onde seu dinheiro foi.

Ele mostra onde seu dinheiro estará.
```
