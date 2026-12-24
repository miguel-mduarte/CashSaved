# Ponk — Documentação do Projeto

Estado atual do produto, telas, features e arquitetura. Documento de referência para o estado do MVP.

> Referência técnica inicial 3da8338 · Branch de desenvolvimento: `develop`

---

## 1. Visão geral

Ponk é uma plataforma de gestão financeira pessoal (SaaS) cujo objetivo é evoluir de um gestor financeiro para um **assistente financeiro inteligente**. O MVP cobre o ciclo completo: cadastrar/importar transações, organizar por categorias e contas, acompanhar investimentos e **projetar o futuro financeiro** (previsão de saldo e comprometimento de renda).

Princípios de produto:

- Reduzir o cadastro manual (importação de extratos + categorização automática).
- Dar visão de futuro, não só do passado (previsão financeira).
- Privacidade: o processamento de extratos acontece **no navegador**; o arquivo não é enviado nem armazenado.

---

## 2. Stack técnica

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| Linguagem | TypeScript (strict) |
| UI | React 19, TailwindCSS v4, shadcn/ui, Radix UI, lucide-react |
| Backend | Supabase (PostgreSQL + Auth + Storage + RLS) |
| Autenticação | Google OAuth (Supabase Auth) |
| PDF | `pdfjs-dist` (extração de texto no cliente) |
| Fonte | Figtree (`next/font`) |

Padrões de arquitetura:

- **Server Actions** em `src/actions/<domínio>.ts` para mutações financeiras. A saída de sessão fica em `src/components/dashboard/actions.ts`.
- **Sessão** verificada no middleware, no layout do dashboard, nas páginas que consultam dados privados e nas ações.
- **RLS** em todas as tabelas de usuário (`auth.uid() = user_id`).
- **Tipos de domínio** centralizados em `src/types/<domínio>.ts`.
- **Valores monetários** como `numeric(12,2)`; convenção de transação: `amount` sempre positivo + `type` (`income`/`expense`) carrega o sinal.
- **Datas em formulário** via `DatePicker` próprio (nunca `<input type="date">`).

---

## 3. Autenticação e onboarding

- Login via **Google OAuth** (`/login`).
- O callback (`src/app/auth/callback/route.ts`) troca o código por sessão e **sincroniza o perfil** na tabela `profiles`.
  - Usa `upsert` com `ignoreDuplicates: true`: preenche nome/foto a partir do Google **somente no primeiro acesso**, preservando edições do usuário em logins seguintes.
- Proteção de rota: o layout do dashboard redireciona para `/login` se não houver usuário.
- Middleware (`src/lib/supabase/middleware.ts`) mantém a sessão válida.

---

## 4. Navegação e telas

### Sidebar (menu lateral)

Layout responsivo: sidebar fixa em `≥md`, barra inferior e hub Mais em telas menores. Itens centralizados em `src/components/dashboard/nav-items.ts`:

| Tela | Rota | Descrição |
| --- | --- | --- |
| Visão geral | `/dashboard` | Resumo financeiro do mês |
| Transações | `/dashboard/transactions` | Lançamentos manuais + filtros |
| Previsão | `/dashboard/forecast` | Projeção de saldo e comprometimento |
| Simulador | `/dashboard/simulator` | Compara prazos e sugere outro mês sem gravar |
| Mais | `/dashboard/more` | Destinos secundários |
| Categorias | `/dashboard/categories` | Categorias de entrada/saída |
| Investimentos | `/dashboard/investments` | Carteiras e operações |
| Contas | `/dashboard/accounts` | Contas bancárias e cartões |
| Importar | `/dashboard/import` | Upload e revisão de extratos |

### Menu do usuário (header)

Dropdown no avatar (`src/components/dashboard/user-menu.tsx`):

```
Perfil          → diálogo de edição (nome, foto, e-mail, data de criação)
Configurações   → /dashboard/settings
Tema            → submenu Claro / Escuro
Ajuda           → /dashboard/help
──────────
Sair
```

> Configurações oferece tema funcional. Idioma, moeda e ajustes de acessibilidade estão sinalizados como futuros.

---

## 5. Features por módulo

### 5.1 Visão geral (Dashboard)

- BalanceHero com seleção de mês e ocultação de valores, atalhos e seções recolhíveis.
- Métricas calculadas em `src/lib/financial-metrics.ts`, sobre o intervalo `[início do mês, início do próximo mês)`.
- Componente: `src/components/dashboard/financial-overview.tsx`.

### 5.2 Transações

- CRUD completo de lançamentos (`src/actions/transactions.ts`).
- Convenção: `amount` positivo + `type` (`income`/`expense`).
- Cada transação pode ser vinculada a **uma conta OU um cartão** (nunca os dois).
- Componentes: `transaction-form`, `transaction-list`, `edit-transaction-form`, `row-actions`, `transaction-filters`, `transaction-category-select`, `transaction-source-select`.
- Categorias filtradas pelo tipo selecionado (receita mostra só categorias de entrada e vice-versa).
- Filtros via URL/search params (páginas server-rendered).
- Exclusão sempre com `.eq("id", id).eq("user_id", user.id)` além da RLS.

### 5.3 Categorias

- Categorias **tipadas**: `income` (Entrada) ou `expense` (Saída) — `src/types/category.ts`.
- Cor personalizável (com fallback em CSS variables do tema).
- CRUD via `src/actions/categories.ts`; criação inline a partir de sugestões na importação (`createCategoryFromSuggestion`).
- Componentes: `category-form`, `category-list`, `category-color-select`.

### 5.4 Contas e Cartões

- **Contas bancárias**: nome, banco, tipo (`checking`/`savings`/`cash`/`investment`), saldo inicial, cor.
- **Cartões de crédito**: nome, banco, bandeira (`visa`/`mastercard`/`elo`/`amex`/`hipercard`/`other`), limite total e utilizado, dia de fechamento e vencimento, cor.
- Relacionamento: um **cartão pertence a uma conta**; uma conta pode ter vários cartões.
- Resumo no topo: saldo total, limite total, utilizado e disponível, com barra de utilização e indicadores semânticos (utilização > 80% / > 100%, saldo negativo).
- Actions em `src/actions/accounts.ts`; componentes em `src/components/accounts/`.

### 5.5 Importação de extratos

Fluxo: **Upload → Detecção do banco → Parser → Normalização → Categorização automática → Revisão → Inserção em lote**.

- **Parsing 100% no cliente** (funções puras); nenhum arquivo é enviado/armazenado. A Server Action só insere após revalidar.
- Formatos suportados:

| Formato | Bancos | Parser |
| --- | --- | --- |
| OFX | genérico (inclui Itaú, Santander) | `parse-ofx.ts` |
| CSV | Nubank | `parsers/nubank.ts` |
| CSV | Inter | `parsers/inter.ts` |
| CSV | PicPay | `parsers/picpay.ts` |
| PDF | Mercado Pago | `parsers/mercado-pago.ts` + `parse-pdf.ts` |

- **Formato interno único** `ImportedTransaction` (`date`, `description`, `amount` positivo, `type`, `externalId?`) — `src/types/import.ts`.
- **Detecção** por conteúdo/cabeçalho em `detect-bank.ts` (orquestra `parseStatement`).
- **Normalização** (`normalize.ts`): datas BR/ISO/OFX, valores BR (`parseBrazilianAmount`), moeda com `R$` e sinal Unicode (`parseBrazilianCurrency`).
- **Categorização automática** (`categorize.ts`): aprende do histórico já categorizado do usuário e cai para regras estáticas; limpa ruído bancário antes de casar; só sugere categorias do mesmo tipo.
- **Tela de revisão**: lista editável com categoria por linha, remoção, contagem de categorizadas e escolha obrigatória de **conta/cartão de destino**.
- **Conflitos** por conteúdo para linhas sem identificador. Quando presente, o identificador externo tem precedência, inclusive no CSV Nubank. O índice único parcial combina usuário e external_id, sem separar contas.
- **Inserção em lote** (`createImportedTransactions`, até 5000 linhas). O servidor rejeita o lote se parseRows descartar alguma linha. Categorias incompatíveis ou indisponíveis bloqueiam a confirmação. A origem é única por lote e a conta sugerida requer confirmação. A confirmação envia o ID e a versão do candidato. A função import_transactions valida o vínculo e substitui na mesma transação. [Decisão, implantação e limites](docs/adr/002-integridade-e-importacao.md).

Detalhes técnicos do PDF (Mercado Pago):
- Texto extraído no navegador via `pdfjs-dist`, preservando a **ordem do content-stream** (reconstruir por geometria embaralharia as colunas Valor/Saldo).
- Cada movimento é ancorado na linha terminadora `<id> R$ <valor> R$ <saldo>` e no início por data `DD-MM-YYYY`.
- O worker do pdfjs é servido de `public/pdf.worker.min.mjs` (copiado pelo `postinstall` via `scripts/copy-pdf-worker.mjs`; gitignored).

### 5.6 Previsão financeira

Projeta os próximos **12 meses** combinando transações reais + receitas/despesas planejadas.

- **Planejamentos** (`planned_expenses`): título, valor, tipo (`income`/`expense`), recorrência (`once`/`monthly`/`yearly`), intervalo (`recurrence_interval`, p.ex. 3 = trimestral) e data prevista.
- **Overrides** (`planned_expense_overrides`): ajustam uma ocorrência mensal específica sem alterar a recorrência base.
- **Motor** (`src/lib/forecast-engine.ts`):
  - Saldo inicial = soma dos `initial_balance` das contas.
  - **Saldo acumulado** mês a mês (`cumulativeBalance`).
  - **Comprometimento da renda** = despesas / receita por mês.
  - **Faixas de risco** no [glossário de contratos](docs/agentes/produto.md), cobertas por tests/previsao.test.mjs.
- **Telas/Componentes** (`src/components/forecast/`):
  - `forecast-insights` — destaques/alertas.
  - `forecast-timeline` — barras por mês (verde/amarelo/vermelho).
  - `planned-expense-form` + `planned-expenses-list` — cadastro e gestão dos planejamentos.
  - `forecast-summary` — detalhamento por mês (receita, despesa, saldo previsto, comprometimento, saldo acumulado).
- Labels de recorrência via `formatRecurrenceLabel(recurrence, interval)`.

### 5.7 Investimentos

- **Catálogo global de ativos** (`assets`): símbolo, nome, tipo (`stock`/`etf`/`fii`/`crypto`/`fixed_income`/`other`), mercado, moeda.
- **Cache de cotação** (`asset_prices`).
- **Carteiras** (`portfolios`): com carteira padrão única por usuário.
- [Posições em BRL](docs/adr/006-posicoes.md) com compras, vendas e dividendos. Juros anteriores compatíveis podem ser lidos. O banco rejeita saldo negativo em qualquer ponto do histórico. A tela separa custo de aquisição, ganho realizado e proventos brutos e líquidos.
- Métricas em `src/lib/investment-metrics.ts`; componentes `investment-overview`, `portfolio-form`, `operation-form`.

### 5.8 Perfil, Tema e Ajuda (menu do usuário)

- **Perfil** (`profile-dialog.tsx`): edita **nome** e **foto**; exibe **e-mail** e **data de criação da conta** (somente leitura).
  - Foto enviada para o bucket Storage `avatars` (`<user_id>/<timestamp>`); URL pública salva em `profiles.avatar_url`.
  - Server Action `src/actions/profile.ts` (`updateProfile`) atualiza `profiles` e revalida o layout.
  - O layout usa `profiles` para nome e foto, com fallback do OAuth. A saudação da visão geral ainda consulta diretamente os metadados ou o e-mail.
- **Tema** claro/escuro:
  - Classe `dark` no `<html>` + `localStorage` (`theme`).
  - `Script no layout raiz` aplica o tema **antes da pintura** (sem flash); padrão escuro.
  - Hook `useTheme` (`src/components/theme/use-theme.ts`) lê o estado via `useSyncExternalStore`.
- **Ajuda** (`/dashboard/help`): contato de suporte + FAQ.

---

## 6. Modelo de dados

Fonte central: `database/schema.sql` (tabelas, constraints, triggers, RLS, grants e Storage).

| Tabela | Função |
| --- | --- |
| `profiles` | Perfil do usuário (`id` = `auth.users.id`, `full_name`, `avatar_url`) |
| `categories` | Categorias tipadas (`income`/`expense`) com cor |
| `transactions` | Lançamentos (`amount`+`type`, vínculo opcional a conta/cartão) |
| `planned_expenses` | Receitas/despesas planejadas (recorrência + intervalo) |
| `planned_expense_overrides` | Ajustes de ocorrência mensal específica |
| `accounts` | Contas bancárias (saldo inicial, tipo, cor) |
| `credit_cards` | Cartões (limite, uso, fechamento/vencimento) vinculados a conta |
| `assets` | Catálogo global de ativos |
| `asset_prices` | Cotação mais recente por ativo |
| `portfolios` | Carteiras de investimento (1 padrão por usuário) |
| `investment_transactions` | Operações de investimento |

Convenções:

- Toda tabela de usuário referencia `profiles(id)` com `on delete cascade`.
- `updated_at` mantido por trigger `update_updated_at_column()`.
- Transação manual admite nenhuma origem ou apenas uma entre `account_id` e `credit_card_id` (constraint `transactions_single_source_check`).

---

## 7. Segurança

- **RLS** habilitado em todas as tabelas de usuário; políticas baseadas em `auth.uid()` (select/insert/update/delete do próprio dado).
- Além da RLS, cinco chaves estrangeiras compostas exigem o mesmo titular para vínculos privados de cartões, transações e investimentos. O ajuste de planejamento tem política própria. Esta descrição acompanha o schema versionado, sem afirmar que o banco hospedado recebeu as migrações.
- **Grants** explícitos para `authenticated`.
- **Storage**: bucket público `avatars`; políticas permitem que cada usuário gerencie apenas objetos sob a pasta com o próprio id (`(storage.foldername(name))[1] = auth.uid()::text`).
- Extratos importados são processados no cliente e **não** são armazenados.

---

## 8. Migrações

`database/schema.sql` é a verdade cumulativa; mudanças incrementais em `database/migrations/` (validar a base de cada arquivo antes de aplicar):

| Migração | Conteúdo |
| --- | --- |
| `20260608_finance_investments_mvp.sql` | Base de investimentos |
| `20260616_forecast_engine.sql` | Planejamentos (forecast) |
| `20260616_forecast_recurrence.sql` | Recorrência de planejamentos |
| `20260619_accounts_cards.sql` | Contas, cartões e vínculo das transações |
| `20260619_category_type.sql` | Tipo `income`/`expense` nas categorias |
| `20260619_avatars_storage.sql` | Bucket `avatars` + policies de Storage |
| `20260620_forecast_yearly.sql` | Recorrência anual |
| `20260620_planned_expense_interval.sql` | Intervalo de recorrência (a cada N meses) |
| `20260620_transactions_external_id.sql` | Deduplicação por identificador |
| `20260621_full_schema_reconcile.sql` | Reconciliação consolidada |
| `20261223_01_ownership.sql` | Integridade entre titulares, PostgreSQL 15+ |
| `20261223_02_atomic_import.sql` | Substituição transacional e controle de versão |
| `20261223_03_money.sql` | Precisão monetária e limites de valores |
| [20261223_04_civil_dates_and_links.sql](database/migrations/20261223_04_civil_dates_and_links.sql) | [Datas, origem e categorias](docs/adr/004-datas-e-vinculos.md), PostgreSQL 16+ |
| [20261224_05_import_identity.sql](database/migrations/20261224_05_import_identity.sql) | Identidade bancária e recibos |
| [20261224_06_investment_positions.sql](database/migrations/20261224_06_investment_positions.sql) | Posições, ordem e precisão de investimentos |

## 9. Estrutura de pastas

```
src/
├── actions/            # Server Actions por domínio
├── app/
│   ├── auth/callback/  # OAuth callback (sincroniza profiles)
│   ├── dashboard/      # Área autenticada (uma pasta por tela)
│   ├── login/          # Login Google
│   └── layout.tsx      # Root: tema + fonte
├── components/
│   ├── accounts/  categories/  dashboard/  forecast/
│   ├── imports/   investments/ transactions/
│   ├── theme/          # Script no layout raiz + useTheme
│   └── ui/             # Design system (shadcn/ui)
├── lib/
│   ├── imports/        # detect-bank, normalize, parsers, parse-*
│   ├── supabase/       # client, server, middleware
│   ├── financial-metrics.ts  forecast-engine.ts  investment-metrics.ts
│   └── formatters.ts
└── types/              # Tipos de domínio

database/
├── schema.sql          # Fonte central
└── migrations/         # SQL incremental

scripts/copy-pdf-worker.mjs   # postinstall do worker pdfjs
```

---

## 10. Estado e próximos passos

**Concluído:** autenticação, dashboard, transações, categorias tipadas, contas/cartões, importação (OFX/CSV/PDF) com categorização automática, previsão financeira (saldo acumulado + comprometimento + timeline + insights), investimentos, menu do usuário (perfil/tema/ajuda).

O simulador distribui centavos pelas últimas parcelas e só recomenda prazos inteiros dentro da previsão. Veja a [política monetária](docs/adr/003-precisao-monetaria.md). Configurações continua parcial. Consulte o [backlog](docs/backlog.md) para prioridades e [engenharia](docs/agentes/engenharia.md) para dependências. Os documentos de visão são propostas históricas.
