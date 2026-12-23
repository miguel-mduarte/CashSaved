> Planejamento histórico. Veja [estado implementado](DOCUMENTACAO.md) e [prioridades atuais](docs/backlog.md).

Se essa documentação reflete o estado real do projeto, então você está MUITO mais avançado do que quando começamos a discutir o roadmap.

Na prática, o MVP financeiro principal está quase completo. A própria documentação lista como próximos passos: simulador de parcelamento, melhor mês para comprar, memória financeira, recorrências na importação, cotações e melhorias de investimentos. 

# O que já considero concluído

## Foundation

* Auth Google
* Supabase
* RLS
* Deploy
* Dashboard shell
* Tema
* Perfil

## Finanças pessoais

* Transações
* Categorias
* Contas
* Cartões
* Dashboard
* Métricas

## Importação

* OFX
* CSV
* PDF
* Normalização
* Categorização automática
* Revisão antes de importar

## Forecast

* Planejamentos
* Recorrência
* Timeline
* Comprometimento de renda
* Alertas básicos

## Investimentos

* Modelagem
* Carteiras
* Operações
* Holdings derivados

---

# O que falta para atingir a visão que definimos

## PRIORIDADE 1

### Simulador de Parcelamento Inteligente

Essa é provavelmente a feature mais importante do posicionamento do CashSaved.

Hoje você consegue prever.

Mas ainda não consegue responder:

```text
Posso comprar isso?
```

Você precisa de:

```text
Produto
Valor
Quantidade de parcelas
Data da compra
```

↓

Simular impacto nos próximos meses.

---

## PRIORIDADE 2

### Melhor mês para comprar

Hoje o forecast existe.

Agora você precisa usar ele para responder:

```text
Qual é o mês mais seguro para essa compra?
```

---

## PRIORIDADE 3

### Detecção automática de recorrências na importação

Você já importa extratos.

Mas ainda falta transformar:

```text
Netflix
Netflix
Netflix
```

em:

```text
Assinatura detectada
```

e oferecer:

```text
Criar planejamento recorrente?
```

---

## PRIORIDADE 4

### Insights pós-importação

Depois de importar:

```text
Analisamos 1248 transações
```

Mostrar:

* Assinaturas encontradas
* Gastos recorrentes
* Categoria dominante
* Delivery em crescimento
* Meses críticos

Isso gera muito valor percebido.

---

# O que eu NÃO faria agora

## Open Finance

Ainda não.

Você já tem:

* OFX
* CSV
* PDF

Isso resolve grande parte do problema.

---

## IA conversacional

Ainda não.

Primeiro faça:

* simulador
* recomendações
* regras

---

## Agente financeiro

Ainda não.

Primeiro prove que:

```text
Forecast
+
Parcelamento
+
Importação
```

geram valor.

---

# O que transforma o CashSaved em algo realmente diferente

Hoje ele é um excelente gestor financeiro. 

O que falta para ele virar o "assistente financeiro inteligente" que definimos é:

1. Simulador de parcelamento
2. Melhor momento de compra
3. Detecção automática de recorrências
4. Memória financeira
5. Recomendações proativas

Quando essas 5 peças existirem, o usuário deixa de usar o sistema para registrar gastos e passa a usar para tomar decisões financeiras. E essa era exatamente a visão que definimos para o produto.
