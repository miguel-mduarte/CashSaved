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

**Próximas etapas (MVP produto):**
1. Estruturas de dados financeiros (schema Supabase)
2. CRUD de transações
3. Tracking de investimentos
4. Integração Open Finance

---

## Estrutura atual de pastas

```
src/
├── app/
│   ├── auth/callback/        # OAuth callback handler
│   ├── dashboard/            # Área autenticada (layout protegido)
│   ├── login/
│   └── page.tsx
├── components/
│   ├── dashboard/            # Shell: sidebar, header, user-menu, actions
│   └── ui/                   # shadcn primitives
└── lib/
    ├── supabase/             # client.ts, server.ts, middleware.ts
    └── utils.ts              # cn()
```

---

## Convenções específicas do repo

- **Server Actions** para mutações que envolvem auth (ex: `signOut` em `src/components/dashboard/actions.ts`)
- **Auth check em layout**, não em página — `src/app/dashboard/layout.tsx` é o gate único da área autenticada
- **User metadata Google:** ler `user.user_metadata.full_name || .name` e `.avatar_url || .picture` (Google OAuth retorna `picture`)
- **Botão de ícone:** usar `<Button variant="ghost" size="icon-sm">` com ícone do `lucide-react`
- **Active nav state:** comparar `pathname === href` OU `pathname.startsWith(href)` (exceto para `/dashboard` raiz, que exige match exato)
- **Server action em DropdownMenuItem:** chamar via `onSelect` com `event.preventDefault()` (Radix bloqueia `<form action>` dentro do Item)
- **Cores semânticas:** `--success` (verde) e `--destructive` (vermelho) disponíveis como `bg-success`, `text-success`, `border-success`, etc.

---

## Manutenção deste arquivo

Atualizar AGENTS.md sempre que o estado do projeto mudar significativamente (nova feature concluída, mudança de arquitetura, nova convenção, próximas etapas redefinidas). Manter o "Status Atual" sempre refletindo o que existe hoje no repo.
