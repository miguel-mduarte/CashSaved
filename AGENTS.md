# AGENTS.md — CashSaved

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

**Próximas etapas (MVP produto):**
1. Aplicar/validar o schema atualizado de investimentos no Supabase
2. Integrar fonte de cotações para popular `asset_prices` (crypto + bolsa)
3. Adicionar edição/exclusão de carteiras e operações se validado pelo uso
4. Open Finance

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
│   ├── categories/           # CRUD e seleção de categorias
│   ├── dashboard/            # Shell: sidebar, header, user-menu, actions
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
- **User metadata Google:** ler `user.user_metadata.full_name || .name` e `.avatar_url || .picture` (Google OAuth retorna `picture`)
- **Botão de ícone:** usar `<Button variant="ghost" size="icon-sm">` com ícone do `lucide-react`
- **Primitivas shadcn:** usar componentes de `src/components/ui/` para controles de UI (Button, Input, Select, Textarea, Card etc.); criar a primitive shadcn correspondente antes de usar HTML puro em feature components
- **Active nav state:** comparar `pathname === href` OU `pathname.startsWith(href)` (exceto para `/dashboard` raiz, que exige match exato)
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
- **Brand icon:** usar `CashSavedIcon`, que herda `currentColor`; evitar `<img>` quando o ícone precisar acompanhar o tema
- **Métricas financeiras:** manter cálculos agregados em `src/lib/financial-metrics.ts`; componentes de dashboard devem receber métricas prontas
- **Formatadores:** reutilizar `src/lib/formatters.ts` para moeda e datas em vez de recriar `Intl.NumberFormat`/`Intl.DateTimeFormat`
- **Investimentos:** `quantity` e `price` em `numeric(20,8)` (precisão de crypto); `fees` em `numeric(12,2)`; sempre referenciar `assets(id)` em vez de duplicar ticker/nome
- **Catálogo de ativos:** `assets` é compartilhado globalmente e permite criação autenticada no MVP; identificar ativos por `(symbol, market)`
- **Holdings:** derivar de `investment_transactions` em runtime (custo médio, posição, P&L); não criar tabela materializada sem necessidade comprovada

---

## Manutenção deste arquivo

Atualizar AGENTS.md sempre que o estado do projeto mudar significativamente (nova feature concluída, mudança de arquitetura, nova convenção, próximas etapas redefinidas). Manter o "Status Atual" sempre refletindo o que existe hoje no repo.
