# AGENTS.md — Ponk (CashSaved)

## Como trabalhar neste repositório

Ponk é o produto. CashSaved permanece nos identificadores técnicos. As seções de status abaixo registram o histórico. Confira o código e os testes antes de concluir que uma funcionalidade está ausente. Pedidos de análise ou revisão são somente leitura.

1. Leia [fluxo](WORKFLOW.md), [execução](docs/agentes/execucao.md) e [testes](docs/agentes/testes.md). Confira branch, SHA, status e diffs locais e preparados. Parta de develop em branch curta e cópia isolada. Preserve alterações alheias.
2. Defina resultados, limites e um caso negativo. Para regras financeiras, consulte [produto](docs/agentes/produto.md). Para código, [engenharia](docs/agentes/engenharia.md). Para telas, [interface](docs/agentes/interface.md). Para dados, autenticação, importação e integrações, [segurança](docs/agentes/seguranca.md) e [dados](docs/agentes/dados.md). Aplique [privacidade](docs/agentes/privacidade.md) ao alterar coleta, conteúdo ou exportação.
3. Siga TDD. Demonstre a falha pertinente antes de alterar o comportamento, faça a menor mudança e refatore com testes passando. Ao preservar um comportamento, caracterize-o primeiro. Use somente exemplos sintéticos.
4. Execute `npm run check` e confira a [qualidade](docs/agentes/qualidade.md). Registre evidências e pendências no [modelo de tarefa](docs/agentes/tarefa.md). Não reduza verificações para obter aprovação. Mantenha estas instruções comuns no AGENTS.md.
5. Implementar não autoriza integrar, publicar, contratar serviços, usar dados financeiros reais ou executar SQL remoto. Push e PR conforme o escopo autorizado. Nunca use push forçado, descarte mudanças de terceiros ou mova a sessão de outra pessoa.

Guia de contexto para agentes de IA trabalhando neste repositório.

---

## Projeto

CashSaved é um SaaS de gestão financeira focado em:
- Integração Open Finance
- Acompanhamento de investimentos
- Monitoramento de ativos em tempo real
- Analytics financeiro

Prioridades: segurança, escalabilidade, arquitetura limpa, iteração rápida de MVP.

Fase atual: transição de **infraestrutura** para **desenvolvimento de produto**.

---

## Stack

- **Frontend:** Next.js (App Router), TypeScript, TailwindCSS, shadcn/ui
- **Backend:** Supabase (PostgreSQL + Auth)
- **Deploy:** Vercel
- **Auth (MVP):** Google OAuth apenas

---

## Estrutura de Componentes

### `src/components/ui/`
Primitivas de design system (Button, Card, Input, Dialog, Avatar, DropdownMenu, Sheet...).
- Devem ser **genéricos**
- **Sem** lógica de negócio
- Reutilizáveis entre features

### `src/components/<feature>/`
Componentes específicos de domínio (ex: `auth/`, `dashboard/`, `transactions/`).
- Podem conter lógica de negócio
- Compõem primitivas de `ui/`

### `src/app/`
- Apenas: rotas, layouts, loading, boundaries de SSR
- Páginas **finas** — delegar UI/lógica para componentes

---

## Autenticação

**MVP usa exclusivamente Google OAuth.** Não implementar até validação pós-MVP:
- email/senha
- signup flows
- password reset
- MFA

### Redirect OAuth
Sempre usar:
```ts
redirectTo: `${location.origin}/auth/callback`
```
Nunca hardcodar `localhost`.

### Supabase Redirect URLs (configuradas)
- `http://localhost:3000/auth/callback`
- `https://*.vercel.app/auth/callback`

---

## Variáveis de Ambiente

Obrigatórias:
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Regras:
- Nunca commitar `.env.local` ou segredos
- Manter `.env.example` atualizado
- Produção via Vercel env vars

---

## Git Workflow

### Branches
- `main` — produção estável
- `develop` — integração principal (alvo dos PRs)
- `feature/*` — novas features
- `fix/*` — correções
- `chore/*` — manutenção/config

### Iniciar feature
```bash
git checkout develop
git pull
git checkout -b feature/nome
```

### Commits semânticos
`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `style:`, `test:`

Exemplos:
- `feat: create dashboard sidebar`
- `fix: resolve auth redirect issue`

### PR Flow
1. Push da branch
2. PR para `develop`
3. Revisar e validar build
4. Merge e deletar branch

---

## Deploy (Vercel)

- `develop` → staging/preview
- `main` → produção

---

## UI/UX

Identidade: fintech moderno, enterprise limpo, minimalista, alta legibilidade, responsive-first, sutil toque premium.

Evitar: animações excessivas, poluição visual, layouts complexos demais.

---

## Code Quality

**Sempre:**
- Tipos TypeScript
- Import aliases (`@/`)
- Componentes modulares
- Separar UI de lógica de negócio
- Validar build de produção antes do PR

**Evitar:**
- Componentes monolíticos
- Abstrações prematuras
- Lógica duplicada
- URLs hardcoded
- Imports relativos profundos

---

## Comandos

```bash
npm run dev      # desenvolvimento
npm run build    # build de produção
npm run start    # iniciar produção
```

---

## Prioridades MVP

1. Foundation
2. Arquitetura do dashboard
3. Estruturas de dados financeiros
4. Transações
5. Investimentos
6. Open Finance

Evitar features enterprise prematuras.

---

## Princípios

- Ship early
- Arquitetura escalável, sem complexidade desnecessária
- Validação de produto em primeiro lugar
- Segurança em primeiro lugar
- Consistência > esperteza
- Construir sistemas reutilizáveis progressivamente

---

## Status Atual

A validação compartilhada inclui políticas do repositório, lint, TypeScript, testes financeiros, build com destino fictício e verificação HTTP sem sessão. A autorização no banco exige validação em ambiente isolado.

**Infraestrutura concluída:** Next.js, shadcn/ui, Supabase, Google OAuth, middleware de proteção, persistência de sessão, deploy Vercel, workflow Git, organização de sprints.

**Dashboard shell concluído** (branch `feature/dashboard-shell`):
- Layout responsivo com sidebar fixa (`≥md`) e Sheet lateral (`<md`)
- Header sticky com user menu (avatar + dropdown + signout via `onSelect` chamando server action)
- Proteção de auth movida para `src/app/dashboard/layout.tsx`
- Itens de navegação centralizados em `src/components/dashboard/nav-items.ts`
- Active state via `usePathname` (match exato para `/dashboard`, `startsWith` para o resto)
- Placeholders "Em desenvolvimento" para Transações, Investimentos, Contas e Configurações (`src/components/dashboard/in-development.tsx`)
- Cards de resumo no dashboard com `border-b-4` colorido (`--success` / `--destructive`) e ícone com fundo tonal

**Schema financeiro inicial concluído** (branch `feature/database-schema`):
- Arquivo central em `database/schema.sql`
- Extensão `pgcrypto` habilitada para `gen_random_uuid()`
- Tabelas base do MVP: `profiles`, `categories` e `transactions`
- Relacionamento de `profiles.id` com `auth.users(id)` usando `on delete cascade`
- `categories.user_id` e `transactions.user_id` vinculados a `profiles(id)` com `on delete cascade`
- `transactions.category_id` opcional com `on delete set null`
- `transactions.type` limitado por check constraint a `income` ou `expense`
- Valores monetários armazenados em `numeric(12,2)`
- Campos `created_at` e `updated_at` padronizados nas tabelas

**RLS e políticas de segurança concluídas** (branch `feature/database-rls`):
- Função `update_updated_at_column()` criada para manter `updated_at`
- Triggers de `updated_at` em `profiles`, `categories` e `transactions`
- Row Level Security habilitado nas três tabelas
- Políticas por usuário usando `auth.uid()` para isolamento de dados
- `profiles`: usuário pode visualizar, inserir e atualizar apenas o próprio perfil
- `categories` e `transactions`: usuário pode criar, ler, atualizar e deletar apenas os próprios registros
- Grants de `select`, `insert`, `update` e `delete` para role `authenticated`

**Sistema de transações concluído** (branch `feature/transaction-system`):
- Callback OAuth sincroniza automaticamente `auth.users` com `profiles` após login Google
- `src/actions/transactions.ts` centraliza criação, edição e exclusão
- `src/types/transaction.ts` centraliza tipos e listas permitidas (`income`, `expense`, filtros)
- Página `/dashboard/transactions` substituiu o placeholder por formulário, filtros e listagem
- Formulário cria receitas e despesas com `type` separado e `amount` sempre positivo
- Campos da transação: tipo, título, valor, categoria, data e descrição opcional
- Listagem ordenada por `transaction_date desc` e `created_at desc`
- Filtros iniciais via URL/search params: `all`, `income`, `expense`, `from` e `to`
- Datas usam DatePicker próprio (`src/components/ui/date-picker.tsx`) para respeitar o tema dark
- Edição de título, valor, categoria, data e descrição via Dialog shadcn
- Exclusão de transações via Server Action com confirmação em AlertDialog shadcn
- Sem dependências novas; validação manual em Server Action com Supabase SSR

**Categorias de transações concluídas:**
- Rota `/dashboard/categories` adicionada à navegação
- CRUD completo de categorias com Server Actions em `src/actions/categories.ts`
- Cores semânticas selecionáveis e armazenadas no banco
- Exclusão usa `on delete set null`, preservando transações existentes
- Categorias disponíveis nos formulários de criação e edição de transações
- Categorias têm `type` (`income` / `expense`) — entradas (ex: Salário, Bolsa) e saídas; versionado em `database/schema.sql` e migração `database/migrations/20260619_category_type.sql` (default `expense`)
- Formulários de transação/importação filtram as categorias pelo tipo selecionado (receita mostra só categorias de entrada, e vice-versa)
- Regras de categorização da importação são tipadas; `suggestCategoryId`/`suggestCategoryName` recebem o `type` e só casam categorias do mesmo tipo

**Branding inicial concluído:**
- Ícone do porquinho adicionado em `public/cashsaved-icon.svg`
- Componente `CashSavedIcon` usa o SVG como máscara e herda `currentColor`
- Ícone aplicado no login, sidebar desktop/mobile e metadata da aplicação

**Métricas financeiras do dashboard concluídas** (P1):
- Dashboard calcula saldo mensal, resumo de receitas e resumo de despesas com dados reais de `transactions`
- Métricas do mês usam intervalo `[início do mês, início do próximo mês)`
- Breakdown de categorias agrupa despesas do mês por `category_id`
- Transações sem categoria aparecem como "Sem categoria"
- Cores de categorias aceitam valor salvo no banco; fallbacks usam CSS variables do tema
- Dashboard exibe últimas 5 transações ordenadas por `transaction_date desc` e `created_at desc`
- `src/lib/financial-metrics.ts` centraliza cálculo de métricas e agrupamentos
- `src/lib/formatters.ts` centraliza formatação de moeda, data curta e mês
- `src/components/dashboard/financial-overview.tsx` renderiza cards, categorias e recentes

**Forecast Engine concluído (V1 completo):**
- Rota `/dashboard/forecast` adicionada à navegação lateral
- `planned_expenses` versionada em `database/schema.sql`; migrações incrementais: `20260616_forecast_engine.sql`, `20260616_forecast_recurrence.sql`, `20260620_forecast_yearly.sql`, `20260620_planned_expense_interval.sql`
- CRUD completo de planejamentos financeiros com Server Actions em `src/actions/forecast.ts`
- Tipos de domínio centralizados em `src/types/forecast.ts`; helper `formatRecurrenceLabel(recurrence, interval)` para labels de recorrência
- Forecast dos próximos 12 meses calculado em `src/lib/forecast-engine.ts`
- Forecast considera `transactions` registradas e `planned_expenses`
- `planned_expenses` suporta `type` (`income` / `expense`), `recurrence` (`once` / `monthly` / `yearly`) e `recurrence_interval` (inteiro ≥ 1; padrão 1)
- `recurrence_interval` permite recorrências a cada N meses: bimestral (2), trimestral (3), semestral (6) ou qualquer intervalo personalizado
- `planned_expense_overrides` permite ajustar uma ocorrência mensal (intervalo 1) específica sem alterar a recorrência base
- Para cada mês o engine calcula: receitas registradas, receitas previstas, despesas registradas, despesas planejadas, saldo do mês (`projectedBalance`), saldo acumulado (`cumulativeBalance`, partindo do `initial_balance` das contas), comprometimento da renda (`commitment = despesas / receitas`) e nível de risco (`ForecastRisk`: `healthy` / `attention` / `risk` / `critical`)
- Faixas de risco: saudável (< 50%), atenção (50–75%), alto risco (75–90%), crítico (≥ 90% ou saldo acumulado negativo)
- UI em `src/components/forecast/`: `forecast-page.tsx`, `forecast-summary.tsx`, `planned-expense-form.tsx`, `planned-expenses-list.tsx`
- Novos componentes: `forecast-timeline.tsx` (barras horizontais coloridas por risco para visualização dos 12 meses), `forecast-insights.tsx` (insights proativos automáticos: meses críticos, saldo negativo iminente, comprometimento crescente, melhor mês, compromissos terminando)
- Formulários de criação e edição apresentam Select com presets (Uma vez, Mensal, Bimestral, Trimestral, Semestral, Anual, Personalizado); "Personalizado" revela input numérico "A cada X meses"

**Investimentos MVP implementado:**
- Schema central em `database/schema.sql` cobre catálogo de ativos, cotações, portfólios e operações
- `assets`: catálogo global compartilhado (ticker, nome, `type`, `market`, `currency`, `metadata jsonb`); único por `(symbol, market)`
- `type` de ativo limitado por check: `stock`, `etf`, `fii`, `crypto`, `fixed_income`, `other`
- `asset_prices`: cache 1:1 da última cotação por ativo, com `source` e `fetched_at`
- `portfolios`: usuário pode ter múltiplos; índice parcial garante apenas um `is_default` por usuário
- `investment_transactions`: ligado a `user_id`, `portfolio_id` e `asset_id`; `type` aceita `buy`, `sell`, `dividend`, `interest`, `split`, `transfer_in`, `transfer_out`, `fee`
- Precisão: `quantity` e `price` em `numeric(20,8)` para suportar crypto; `fees` em `numeric(12,2)`
- Holdings (posição atual, custo médio, P&L) são derivados das transações — não materializados
- RLS: `assets` permite leitura e criação para `authenticated`; `asset_prices` permite leitura; `portfolios` e `investment_transactions` isolados por `auth.uid() = user_id`
- Triggers `updated_at` aplicados em `assets`, `portfolios` e `investment_transactions`
- Índices por `user_id+transaction_date`, `portfolio_id` e `asset_id` em `investment_transactions`
- Tipos compartilhados em `src/types/investment.ts` (`Asset`, `Portfolio`, `InvestmentTransaction`, `Holding`, listas de tipos)
- Rota `/dashboard/investments` implementada com criação de carteiras e operações
- Operações MVP: compra, venda e dividendos
- Venda valida quantidade disponível antes do insert
- Holdings calculadas em runtime com quantidade atual, preço médio, valor investido e P&L realizado
- Cards exibem valor investido, posições abertas e proventos registrados
- Listagens exibem posições atuais e últimas operações
- Suporte a crypto: usa o mesmo modelo de stocks com `type='crypto'`, `market` opcional (ex: `BINANCE`, `ETH`) e `metadata` para campos específicos (rede, contrato)
- Suporte a stocks: `market` identifica a bolsa (`B3`, `NYSE`, `NASDAQ`); `currency` permite separar BRL vs USD por ativo

**Módulo de Contas e Cartões concluído:**
- Rota `/dashboard/accounts` substituiu o placeholder "Em desenvolvimento"
- CRUD completo de contas bancárias e cartões de crédito com Server Actions em `src/actions/accounts.ts`
- Tipos de domínio centralizados em `src/types/account.ts` (`Account`, `CreditCard`, `AccountsSummary`, listas de tipos/bandeiras/labels)
- Contas (`accounts`): `name`, `bank`, `type` (`checking`/`savings`/`cash`/`investment`), `initial_balance` (`numeric(12,2)`, aceita negativo), `color`
- Cartões (`credit_cards`): `name`, `bank`, `brand` (`visa`/`mastercard`/`elo`/`amex`/`hipercard`/`other`), `credit_limit`, `used_amount`, `closing_day`, `due_day` (1–31), `color`
- Dashboard de contas exibe saldo total, limite total, limite utilizado e limite disponível (somatórios calculados na página)
- Listagem de contas mostra nome, banco/tipo e saldo; saldo negativo destacado com `--destructive`
- Listagem de cartões mostra limite, utilizado, disponível e barra visual de utilização
- Indicadores semânticos no cartão: utilização > 80% usa âmbar (`amber-500`); > 100% usa `--destructive` ("Limite estourado")
- Cores reutilizam a paleta de `categoryColors` via `accountColors`
- UI separada em `src/components/accounts/` (`accounts-summary`, `account-form`, `account-list`, `credit-card-form`, `credit-card-list`, `account-color-select`)
- Implementação serve de fundação para Open Finance, Forecast Engine, parcelamentos e assinaturas (sem integrá-los ainda)
- Tabelas `accounts` e `credit_cards` versionadas em `database/schema.sql` e na migração incremental `database/migrations/20260619_accounts_cards.sql` (RLS por `auth.uid() = user_id`, triggers de `updated_at`, grants para `authenticated`)
- `credit_cards` aplica checks de `credit_limit >= 0`, `used_amount >= 0` e `closing_day`/`due_day` entre 1 e 31
- Relacionamento cartão → conta: `credit_cards.account_id` (`not null`, `on delete cascade`) — uma conta tem N cartões, um cartão pertence a uma conta; formulário/edição de cartão exigem uma conta existente
- Relacionamento transação → conta/cartão: `transactions.account_id` e `transactions.credit_card_id` (`on delete set null`), com `transactions_single_source_check` garantindo no máximo um dos dois preenchido
- Transações trazem um seletor "Conta ou cartão" (`TransactionSourceSelect`, campo `source` codificado como `account:<id>` / `card:<id>` / `none`); vínculo é opcional para não quebrar lançamentos existentes

**Importação de extratos (V1) concluída:**
- Rota `/dashboard/import` adicionada à navegação lateral (ícone `Upload`)
- Parsing 100% no cliente (funções puras), sem upload/armazenamento de arquivo; Server Action faz apenas o insert em lote revalidando tudo
- Formatos suportados: **OFX (genérico)**, **CSV Nubank**, **CSV Inter**, **CSV PicPay** e **PDF Mercado Pago**
- `src/types/import.ts` define o formato interno único `ImportedTransaction` (`date`, `description`, `amount` positivo, `type`, `externalId?`); `importFormats = ["csv", "ofx", "pdf"]`
- `src/lib/imports/`: `detect-bank.ts` (detecção + orquestração `parseStatement`), `normalize.ts` (datas/valores BR e OFX), `parse-csv.ts`, `parse-ofx.ts`, `parse-pdf.ts`, `parsers/nubank.ts`, `parsers/inter.ts`, `parsers/picpay.ts`, `parsers/mercado-pago.ts`, `categorize.ts` (regras → nome de categoria)
- CSV PicPay (`parsers/picpay.ts`): cabeçalho `data,hora,tipo,"origem / destino",valor,"forma de pagamento"`; data já em ISO (`parseIsoDate`); valor com prefixo `R$`, separador de milhar e sinal `+`/`−` (inclui o menos Unicode U+2212), tratado por `parseBrazilianCurrency`; descrição = `origem / destino` (fallback `tipo`)
- PDF Mercado Pago (`parsers/mercado-pago.ts` + `parse-pdf.ts`): extração de texto no navegador via `pdfjs-dist` preservando a **ordem do content-stream** (não geometria — colunas Valor/Saldo embaralham); cada movimento é ancorado na linha terminadora `<id> R$ <valor> R$ <saldo>` (1º valor = lançamento com sinal, 2º = saldo) e no início por data `DD-MM-YYYY`; `externalId` = ID da operação. Validado contra o extrato real: 24 transações, somas batem com o resumo do PDF
- `extractPdfText(file)` (`parse-pdf.ts`) só roda no cliente; usa `import()` dinâmico do pdfjs e o worker servido em `public/pdf.worker.min.mjs` (copiado pelo `postinstall` em `scripts/copy-pdf-worker.mjs`; arquivo é gitignored). No upload, PDF usa `file.arrayBuffer()` → texto; CSV/OFX seguem usando `file.text()`
- Nubank e Inter em PDF ficaram fora de propósito: já têm OFX+CSV confiáveis e seu layout PDF (multi-coluna) é muito mais frágil. Adicionar novo banco PDF = novo `parsers/<banco>.ts` + detecção em `detect-bank.ts`
- Valores normalizados como `amount` positivo + `type` (sinal define income/expense), consistente com `transactions`
- Categorização automática (`categorize.ts`): (1) aprende do histórico já categorizado do usuário (`buildCategoryLearning`), (2) cai para regras estáticas; `cleanDescription` remove ruído bancário ("Pix enviado", "Compra no débito -", "Cp :12345-", números) antes de casar; `suggestCategoryId` só devolve id de categoria existente
- Sugestão de criação de categorias: quando uma regra sugere um nome que o usuário não tem, a revisão oferece criar a categoria inline via `createCategoryFromSuggestion` (Server Action que retorna o registro, sem redirect, preservando o estado da revisão); cor escolhida deterministicamente pelo nome; ao criar, a nova categoria é aplicada às linhas correspondentes
- Itaú e Santander são cobertos pelo parser OFX genérico; parsers CSV específicos desses bancos ficaram fora por falta de amostras reais
- Tela de revisão (`src/components/imports/`): `file-dropzone.tsx` (drag & drop), `import-review.tsx` (lista editável + categoria por linha + remoção + contagem de categorizadas) e `import-page.tsx` (orquestra upload → revisão e constrói o aprendizado de categorias)
- Importação exige escolher **conta/cartão de destino** (reusa `TransactionSourceSelect`); todas as transações são vinculadas a esse destino
- `src/actions/imports.ts` (`createImportedTransactions`) revalida cada linha, valida posse de categorias e do destino, e insere em lote (limite de 5000 linhas)
- Detecção de recorrências (Fase 6) e insights pós-importação (Fase 9) ainda não implementados — ver `Importacoes-de-extratos.md`
- Extratos de teste ficam em `exemplos-extratos/` (no `.gitignore` — dados financeiros pessoais, não versionar)

**Menu do usuário, perfil e tema concluído:**
- Menu do usuário (`src/components/dashboard/user-menu.tsx`): Perfil (abre `ProfileDialog`), Configurações (link `/dashboard/settings`), Tema (submenu Claro/Escuro), Ajuda (link `/dashboard/help`), separador e Sair. A aba **Configurações foi removida da sidebar** (`nav-items.ts`); segue acessível pelo menu
- **Tema** claro/escuro via classe `dark` no `<html>` + `localStorage` (`theme`). `ThemeScript` (`src/components/theme/theme-script.tsx`) aplica antes da pintura (padrão escuro); hook `useTheme` (`use-theme.ts`) lê o estado com `useSyncExternalStore`. O root layout não força mais `dark` e usa `suppressHydrationWarning`
- **Perfil** (`profile-dialog.tsx`): edita nome e foto, exibe e-mail e data de criação da conta (somente leitura). Foto sobe para o bucket Storage `avatars` (`<user_id>/<timestamp>`), URL pública salva em `profiles.avatar_url`. Server action `src/actions/profile.ts` (`updateProfile`) atualiza `profiles` e revalida o layout
- **`profiles` é a fonte de verdade** de nome/foto: o layout do dashboard lê de `profiles` (fallback no metadata do OAuth). O callback OAuth agora usa `ignoreDuplicates: true` — só popula no 1º login, preservando edições nos logins seguintes
- Bucket `avatars` + policies versionados em `database/schema.sql` (seção STORAGE) e na migração `20260619_avatars_storage.sql`
- Página de Ajuda em `src/app/dashboard/help/page.tsx` (contato de suporte + FAQ)

**Simulador de Parcelamento Inteligente concluído (Forecast — Fase 5):**
- Feature "what-if" 100% client-side: simula o impacto de uma compra sobre o forecast já calculado, sem persistência nem Server Action
- Entrada: produto (rótulo), valor total, data da compra e parcelas extras opcionais; compara automaticamente à vista, 3x, 6x e 12x (`defaultInstallmentOptions`)
- Motor puro em `src/lib/installment-simulator.ts`: `simulateInstallment` distribui o valor em N parcelas mês a mês (última parcela absorve o arredondamento), sobrepõe cada parcela às despesas do mês e recalcula `projectedBalance`, `cumulativeBalance`, `commitment` e `risk` reusando `riskFor` (exportada de `forecast-engine.ts`)
- `compareInstallmentScenarios` avalia todos os prazos e recomenda o **menor número de parcelas que mantém todos os meses saudáveis**; se nenhum for saudável, cai para o que mantém o saldo positivo (atenção) e, por fim, alerta quando nem o prazo mais longo evita saldo negativo (`feasible = minCumulativeBalance >= 0`)
- Tipos em `src/types/installment.ts` (`SimulatedMonth`, `InstallmentScenario`, `InstallmentComparison`); cada cenário reporta parcela, pior risco, saldo mínimo, viabilidade e parcelas além do horizonte de 12 meses
- UI em `src/components/forecast/installment-simulator.tsx`: banner de recomendação, cards de cenário selecionáveis e detalhamento do impacto mês a mês (saldo acumulado antes → depois). Renderizada na `forecast-page.tsx` recebendo `months` e `startingBalance`
- `DatePicker` (`src/components/ui/date-picker.tsx`) ganhou `name` opcional e callback `onChange` para uso fora de `<form>` (mantém retrocompatibilidade: ainda emite hidden input quando `name` é passado)

**Melhor mês para comprar concluído (Forecast — Fase 6) — integrado ao simulador:**
- Não é uma feature separada: o próprio simulador de parcelamento sugere adiar o início da compra quando nenhuma opção (à vista ou parcelada) na data escolhida é saudável
- `compareInstallmentScenarios` agora expõe `hasSafeOption` (existe opção segura já na data?) e `betterStartMonth` (mês mais próximo à frente com uma opção segura, ou `null`)
- **Segurança é relativa à linha de base, não absoluta**: `isSafeScenario` = `feasible` (saldo nunca negativo) **e** `worstRisk <= baselineWorstRisk` (a compra não agrava o risco além do que a previsão já tem sem ela). Isso é essencial porque `simulateInstallment` calcula `worstRisk` sobre os 12 meses incluindo os meses-base — exigir "saudável absoluto" nunca dispararia a sugestão quando a previsão já tem algum mês em atenção/risco
- Helper interno `findBetterStartMonth` em `src/lib/installment-simulator.ts`: caminha os meses do horizonte estritamente após a data escolhida e retorna o primeiro em que alguma opção é segura (escolhe a de menos parcelas via `fewestInstallments`)
- Tipo `BetterStartMonth` em `src/types/installment.ts` (mês + melhor cenário começando nele)
- UI em `src/components/forecast/installment-simulator.tsx`: banner extra com a sugestão e botão "Usar esse mês" que ajusta a data da compra (o `DatePicker` é remontado via `key={purchaseDate}` por ser não-controlado)
- Estilos de risco extraídos para `src/components/forecast/risk-styles.ts` (`riskBadgeClass`/`riskTextClass`)

**Navegação mobile-first (estilo banco digital) concluída:**
- Arquitetura de informação em 2 níveis: navegação **primária** (`primaryNavItems`) e destinos **aninhados** (`secondaryNavItems`) em `src/components/dashboard/nav-items.ts`
- Primária (máx. 5): Início, Transações, Previsão, Investir, **Mais**. Aninhados (no hub "Mais"): Contas, Categorias, Importar
- **Bottom tab bar** no mobile (`src/components/dashboard/bottom-nav.tsx`, `fixed bottom`, `md:hidden`) substituiu o menu hambúrguer; `mobile-sidebar.tsx` foi removido. Header mobile agora exibe a marca
- **Sidebar desktop** (`sidebar-nav.tsx`) lista os primários (sem "Mais") + seção "Mais" com os aninhados
- Hub **`/dashboard/more`** (`src/app/dashboard/more/page.tsx`): lista Contas, Categorias, Importar + Configurações/Ajuda em cards de link (mobile)
- Active state centralizado em `isNavItemActive(pathname, item)`; itens com `matchPrefixes` (ex.: "Mais") ativam em rotas aninhadas
- `DashboardShell` renderiza `<BottomNav />` e dá `pb-24` no `<main>` (mobile) para não sobrepor o conteúdo

**Home (dashboard) redesenhada para mobile:**
- `financial-overview.tsx` recomposto: removidos os 3 cards grandes e o `MobileBalanceCard`
- **`BalanceHero`** (`balance-hero.tsx`, client): saldo em destaque, navegação de mês inline, receitas/despesas compactos e toggle de olho que oculta valores (persistido em `localStorage` `cs:hide-balance`)
- **`QuickActions`** (`quick-actions.tsx`): atalhos em carrossel horizontal (Lançar, Importar, Previsão, Investir, Contas, Categorias)
- Seções **colapsáveis** via `CollapsibleSection` (`src/components/ui/collapsible-section.tsx`, `<details>` nativo, zero JS): "Top categorias" (fechada) e "Transações recentes" (aberta)

**Aba Transações reorganizada (ações aninhadas):**
- Action bar no topo: **Nova transação** (Dialog), **Importar** e **Categorias** (links)
- `NewTransactionDialog` (`new-transaction-dialog.tsx`) abre o `TransactionForm` num Dialog (lista vira full-width); aceita prop `trigger` para gatilho custom (ex.: chip "Lançar" da Home). `TransactionForm` ganhou prop `embedded` que omite o Card externo
- **Filtro como ícone**: `TransactionFilterButton` (Popover com `Filter`) fica no `CardAction` do header da lista; ponto colorido indica filtro ativo. O card da lista foi renomeado para "Todas as transações". `TransactionFilters` é um form sem Card
- Home: o atalho **"Lançar"** abre o `NewTransactionDialog` direto (Home busca `formCategories`/`accounts`/`cards`); `QuickActions` virou **grade** (`grid-cols-3 sm:grid-cols-6`) em vez de rolagem horizontal

**Demais telas repaginadas (mesmo padrão mobile-first):**
- Padrão único: header enxuto com **action bar** (`FormDialog`), resumo compacto e **listas full-width** (sem mais grid `form + lista`)
- `FormDialog` genérico (`src/components/ui/form-dialog.tsx`): abre um form `embedded` em Dialog. Todos os forms de domínio ganharam prop `embedded` (`AccountForm`, `CreditCardForm`, `CategoryForm`, `PortfolioForm`, `OperationForm`, `PlannedExpenseForm`, além de `TransactionForm`)
- **Contas**: "Nova conta" + "Novo cartão" (desabilitado sem conta) na action bar; `AccountsSummary` compactado de 4 cards grandes para um card com grade de stats
- **Investimentos**: "Nova operação" + "Nova carteira" na action bar; 3 metric cards viraram um card de stats compacto
- **Forecast**: "Novo planejamento" na action bar; simulador de parcelamento e tabela de 12 meses agora em `CollapsibleSection` (fechados); `InstallmentSimulator` e `ForecastSummary` ganharam `embedded`
- **Importação**: já era fluxo de etapa única (upload → revisão), mantida; só alinhado o espaçamento
- **Ajuda**: FAQ virou acordeões (`CollapsibleSection`); **Configurações** segue placeholder "Em desenvolvimento"

**Ações de linha via menu "três pontos":**
- `RowActions` (`src/components/ui/row-actions.tsx`): substitui os botões soltos de editar/excluir por um kebab (`MoreVertical`) com "Editar" (abre Dialog) e "Excluir" (abre AlertDialog). A exclusão é construída internamente (recebe `deleteAction` + `deleteId`); a edição recebe o `<form>` em `editForm`
- Fechamento do Dialog de edição via `key={entity.updated_at}` no `RowActions`: ao concluir, a Server Action revalida, `updated_at` muda e o componente remonta fechado; se a validação falhar, `updated_at` não muda e o form continua aberto (sem race de unmount)
- Aplicado em `transaction-list`, `category-list`, `account-list`, `credit-card-list`, `planned-expenses-list`. Os forms de edição viraram componentes "form puro" (sem Dialog/Trigger): ex. `EditTransactionForm` (`edit-transaction-form.tsx`) — `edit-transaction-dialog.tsx` e `delete-transaction-button.tsx` foram removidos

**Previsão (forecast) ajustada para mobile:**
- **Simulador de parcelamento** virou rota própria `/dashboard/simulator` (`src/app/dashboard/simulator/page.tsx`, recalcula o forecast via `buildForecast`); aparece no hub "Mais" (`secondaryNavItems`, ícone `Calculator`) e por um botão "Simulador" na previsão. Saiu do corpo da previsão
- **Timeline** (`forecast-timeline.tsx`) reescrita: mês + valor em uma linha e a barra full-width embaixo (antes era label de largura fixa + barra + valor em colunas, que apertava e quebrava no mobile com espaçamento irregular)
- **Forecast de 12 meses** virou **calendário** (`forecast-summary.tsx`): grade de células `MonthCell` (nome do mês + cor de risco + saldo acumulado); o detalhe completo do mês abre em Dialog ao tocar (`MonthDetail`). Não é mais lista vertical
- Atalhos da Home (`quick-actions.tsx`) voltaram para **barra horizontal rolável** (não grade)

**Próximas etapas (MVP produto):**
1. Aplicar no Supabase as migrações ainda não aplicadas: `20260620_forecast_yearly.sql`, `20260620_planned_expense_interval.sql` e `20260619_avatars_storage.sql`
2. Forecast — Fase 8: Memória financeira (detectar gastos anuais recorrentes no histórico e sugerir `planned_expenses`)
3. Importação — Fase 6: Detecção automática de recorrências (transformar repetições em assinaturas/planejamentos)
4. Integrar fonte de cotações para popular `asset_prices` (crypto + bolsa)
5. Adicionar edição/exclusão de carteiras e operações se validado pelo uso
6. Open Finance

---

## Estrutura atual de pastas

```
database/
├── migrations/              # Alterações incrementais para ambientes existentes
└── schema.sql                # Estado completo do schema Supabase + RLS

src/
├── actions/                  # Server actions compartilhadas por domínio
├── app/
│   ├── auth/callback/        # OAuth callback handler
│   ├── dashboard/            # Área autenticada (layout protegido)
│   ├── login/
│   └── page.tsx
├── components/
│   ├── accounts/             # Contas bancárias, cartões e resumo financeiro
│   ├── imports/              # Upload, parsing e revisão de extratos
│   ├── categories/           # CRUD e seleção de categorias
│   ├── dashboard/            # Shell: sidebar, header, user-menu, actions
│   ├── forecast/             # Forecast Engine, receitas previstas e despesas planejadas
│   ├── investments/          # Carteiras, operações e holdings
│   ├── transactions/         # UI específica de transações
│   └── ui/                   # shadcn primitives
├── lib/
│   ├── supabase/             # client.ts, server.ts, middleware.ts
│   └── utils.ts              # cn()
└── types/                    # Tipos compartilhados por domínio
```

---

## Convenções específicas do repo

- **Server Actions** para mutações que envolvem auth (ex: `signOut` em `src/components/dashboard/actions.ts`)
- **Auth check em layout**, não em página — `src/app/dashboard/layout.tsx` é o gate único da área autenticada
- **Perfil (nome/foto):** ler da tabela `profiles` (fonte de verdade, editável); usar `user.user_metadata.full_name || .name` e `.avatar_url || .picture` apenas como fallback. Não sobrescrever `profiles` no login (callback usa `ignoreDuplicates`)
- **Tema:** alternar via `setTheme`/`useTheme` (`src/components/theme/use-theme.ts`); nunca fixar a classe `dark` no `<html>`
- **Botão de ícone:** usar `<Button variant="ghost" size="icon-sm">` com ícone do `lucide-react`
- **Primitivas shadcn:** usar componentes de `src/components/ui/` para controles de UI (Button, Input, Select, Textarea, Card etc.); criar a primitive shadcn correspondente antes de usar HTML puro em feature components
- **Active nav state:** usar `isNavItemActive(pathname, item)` de `nav-items.ts` (match exato para `/dashboard` raiz, `startsWith` para o resto, `matchPrefixes` para hubs). Não duplicar a lógica de comparação
- **Navegação:** primária em `primaryNavItems` (bottom tab bar no mobile / topo da sidebar), máx. 5; destinos aninhados em `secondaryNavItems` (hub `/dashboard/more` no mobile, seção "Mais" na sidebar). Novos destinos secundários entram em `secondaryNavItems`, não no topo
- **Seções "fechadas":** usar `CollapsibleSection` (`src/components/ui/collapsible-section.tsx`, `<details>` nativo) para colapsar blocos pesados; manter conteúdo embutível (sem `Card` próprio) ao colocá-lo dentro
- **Ocultar valores:** o toggle de olho do `BalanceHero` persiste em `localStorage` (`cs:hide-balance`); reusar o padrão em vez de criar novo estado
- **Formulários on-demand:** abrir formulários longos em Dialog via `FormDialog` (`src/components/ui/form-dialog.tsx`), mantendo a listagem como foco. Cada form de domínio expõe prop `embedded` (omite o Card externo) para ser usado dentro do Dialog; o gatilho vai no `trigger`. Server Actions que redirecionam fecham o Dialog naturalmente
- **Páginas de listagem:** padrão é header + action bar (`FormDialog`/links) + resumo compacto + lista full-width — evitar grid `form + lista` que empurra a lista para baixo no mobile
- **Filtros de listagem (UI):** preferir ícone `Filter` em `CardAction` abrindo Popover (ex.: `TransactionFilterButton`), com indicador de filtro ativo; a navegação continua por URL/search params
- **Ações de linha (editar/excluir):** usar `RowActions` (`src/components/ui/row-actions.tsx`) — menu "três pontos", nunca botões soltos de lápis/lixeira. Passar `key={entity.updated_at}` para o Dialog de edição fechar após sucesso; o form de edição é um componente "form puro" (sem Dialog próprio), e a exclusão recebe `deleteAction` + `deleteId`
- **Detalhe sob demanda:** para visões com muitos itens (ex.: forecast de 12 meses), preferir um resumo compacto/calendário com detalhe em Dialog ao tocar, em vez de listas verticais longas
- **Server action em DropdownMenuItem:** chamar via `onSelect` com `event.preventDefault()` (Radix bloqueia `<form action>` dentro do Item)
- **Cores semânticas:** `--success` (verde) e `--destructive` (vermelho) disponíveis como `bg-success`, `text-success`, `border-success`, etc.
- **Schema Supabase:** manter `database/schema.sql` como fonte central para tabelas, constraints, triggers, RLS e grants
- **Migrações:** mudanças para bancos já existentes devem ter SQL incremental em `database/migrations/`
- **Isolamento multiusuário:** qualquer tabela com dados do usuário deve ter `user_id`, RLS habilitado e políticas baseadas em `auth.uid()`
- **Atualização automática:** tabelas com `updated_at` devem usar a função `update_updated_at_column()` via trigger
- **Valores financeiros:** usar `numeric(12,2)` para valores monetários do MVP
- **Actions de domínio:** manter Server Actions compartilhadas em `src/actions/<domain>.ts`, fora de `components/`
- **Tipos de domínio:** manter tipos compartilhados em `src/types/<domain>.ts`, fora da camada de UI
- **Transações:** salvar `amount` positivo e usar `type` (`income` / `expense`) para representar receita ou despesa
- **Filtros de listagem:** preferir URL/search params em páginas server-rendered do dashboard
- **Exclusão de transações:** deletar sempre com `.eq("id", id).eq("user_id", user.id)` além de RLS
- **Datas em formulários:** não usar `<input type="date">`; usar `DatePicker` de `src/components/ui/date-picker.tsx` para evitar UI nativa fora do tema
- **Valores monetários em formulários:** usar `CurrencyInput` de `src/components/ui/currency-input.tsx` (estilo caixa eletrônico: começa em 0,00, dígitos preenchem da direita, vírgula fixa com 2 casas). Submete número com ponto decimal via input oculto `name` (compatível com `Number(value.replace(",", "."))` nas Server Actions); usar `allowNegative` para saldos (ex.: `accounts.initial_balance`). Não usar `<input type="number">` para dinheiro em BRL. Exceção: preço unitário de investimentos usa `numeric(20,8)` (precisão cripto) e segue como `Input` numérico
- **Brand icon:** usar `CashSavedIcon`, que herda `currentColor`; evitar `<img>` quando o ícone precisar acompanhar o tema
- **Métricas financeiras:** manter cálculos agregados em `src/lib/financial-metrics.ts`; componentes de dashboard devem receber métricas prontas
- **Formatadores:** reutilizar `src/lib/formatters.ts` para moeda e datas em vez de recriar `Intl.NumberFormat`/`Intl.DateTimeFormat`
- **Forecast:** manter cálculo de previsão em `src/lib/forecast-engine.ts`; componentes recebem meses já calculados (`ForecastMonth[]`)
- **Planejamentos financeiros:** CRUD em `src/actions/forecast.ts`; sempre filtrar mutações por `.eq("id", id).eq("user_id", user.id)`
- **Recorrências do forecast:** `planned_expenses.recurrence` aceita `once`, `monthly` e `yearly`; `recurrence_interval` (int, padrão 1) define o intervalo em meses para `monthly` (ex.: 3 = trimestral); ajustes de ocorrência mensal específica ficam em `planned_expense_overrides`
- **Labels de recorrência:** usar `formatRecurrenceLabel(recurrence, interval)` de `src/types/forecast.ts`; não hardcodar "Mensal" sem considerar o intervalo
- **Insights de forecast:** `forecast-insights.tsx` gera alertas automáticos a partir de `ForecastMonth[]`; `forecast-timeline.tsx` renderiza barras coloridas por `ForecastRisk`
- **Simulador de parcelamento:** manter a simulação como funções puras em `src/lib/installment-simulator.ts` (sobrepõe parcelas a um `ForecastMonth[]` base já calculado, sem Supabase nem persistência); recomendação prioriza o menor prazo que mantém o forecast saudável; reusar `riskFor` de `forecast-engine.ts` em vez de duplicar as faixas de risco
- **Risco do forecast:** `ForecastRisk` = `healthy` / `attention` / `risk` / `critical`; calculado pelo engine com base em `commitment` e `cumulativeBalance`
- **Investimentos:** `quantity` e `price` em `numeric(20,8)` (precisão de crypto); `fees` em `numeric(12,2)`; sempre referenciar `assets(id)` em vez de duplicar ticker/nome
- **Catálogo de ativos:** `assets` é compartilhado globalmente e permite criação autenticada no MVP; identificar ativos por `(symbol, market)`
- **Holdings:** derivar de `investment_transactions` em runtime (custo médio, posição, P&L); não criar tabela materializada sem necessidade comprovada
- **Contas e cartões:** CRUD em `src/actions/accounts.ts`; sempre filtrar mutações por `.eq("id", id).eq("user_id", user.id)`; `accounts.initial_balance` aceita negativo, limites/faturas de `credit_cards` são `>= 0` e dias entre 1 e 31
- **Resumo de contas:** somatórios (saldo, limite total/utilizado/disponível) calculados na página server-rendered; componentes de UI recebem o resumo pronto
- **Utilização de crédito:** indicadores semânticos no cartão — âmbar para > 80% e `--destructive` para > 100%
- **Cartão pertence a conta:** sempre exigir `account_id` válido e do próprio usuário ao criar/editar cartão (`resolveOwnedAccountId`)
- **Vínculo de transação:** validar a posse de conta/cartão no Server Action via `resolveTransactionSource`; nunca preencher `account_id` e `credit_card_id` ao mesmo tempo
- **Parsers de extrato:** todo parser retorna `ImportedTransaction[]` (formato interno único); manter parsing como funções puras em `src/lib/imports/`, sem efeitos colaterais nem acesso ao Supabase
- **Importação:** parsing no cliente; persistência só via `createImportedTransactions`, que revalida cada linha e a posse de categoria/destino antes do insert

---

## Manutenção deste arquivo

Atualizar AGENTS.md sempre que o estado do projeto mudar significativamente (nova feature concluída, mudança de arquitetura, nova convenção, próximas etapas redefinidas). Manter o "Status Atual" sempre refletindo o que existe hoje no repo.
