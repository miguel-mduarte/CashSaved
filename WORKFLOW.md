# CashSaved — Development Workflow & Git Conventions

## Project Structure

```text
main
develop
feature/*
fix/*
refactor/*
chore/*
```

---

# Branches

## main

Production-ready stable code.

Never develop directly on `main`.

---

## develop

Main integration branch.

All completed features are merged into `develop`.

---

## feature/*

Used for new features.

Examples:

```bash
feature/google-auth
feature/dashboard-layout
feature/transaction-system
```

---

## fix/*

Used for bug fixes.

Examples:

```bash
fix/session-refresh
fix/mobile-sidebar
```

---

## refactor/*

Used for architecture/code improvements.

Examples:

```bash
refactor/auth-structure
refactor/dashboard-components
```

---

## chore/*

Used for tooling/configuration/infrastructure.

Examples:

```bash
chore/eslint-config
chore/update-dependencies
```

---

# Git Workflow

## 1. Update develop

Before starting any task:

```bash
git checkout develop
git pull
```

---

## 2. Create feature branch

```bash
git checkout -b feature/feature-name
```

Example:

```bash
git checkout -b feature/google-auth
```

---

## 3. Develop feature

Work only on the responsibility of the current issue.

---

## 4. Check changes

Follow [AGENTS.md](AGENTS.md) and the [test cycle](docs/agentes/testes.md). Stage only the task files, run `npm run check` before pushing and record results in the PR. Replace example paths with real paths. Review the [optional local hook](docs/agentes/qualidade.md) before enabling it.

```bash
git status
```

---

## 5. Stage changes

```bash
git add -- path/to/changed-file
git diff --cached --check
```

---

## 6. Create commit

### Commit conventions

#### feat

New feature

```bash
git commit -m "feat: configure Google authentication"
```

---

#### fix

Bug fix

```bash
git commit -m "fix: resolve auth redirect loop"
```

---

#### refactor

Code restructuring

```bash
git commit -m "refactor: simplify dashboard layout structure"
```

---

#### chore

Infra/tooling/configuration

```bash
git commit -m "chore: configure eslint and prettier"
```

---

#### docs

Documentation

```bash
git commit -m "docs: update README setup instructions"
```

---

## 7. Push branch

```bash
git push origin feature/google-auth
```

---

## 8. Open Pull Request

Pattern:

```text
feature/* → develop
```

PR title example:

```text
feat: configure Google authentication
```

---

## 9. Review

Before merge:

* test functionality
* validate responsiveness
* validate auth/security
* check console errors
* check TypeScript errors

---

## 10. Merge into develop

After review:

```text
feature/google-auth → develop
```

---

## 11. Delete branch

Local:

```bash
git branch -d feature/google-auth
```

Remote:

```bash
git push origin --delete feature/google-auth
```

---

# Sprint Workflow

## Project Columns

```text
Backlog
Todo
Doing
Review
Done
```

---

## Backlog

Future tasks.

---

## Todo

Current sprint tasks only.

---

## Doing

Tasks currently being developed.

---

## Review

Tasks being tested/reviewed.

---

## Done

Completed tasks.

---

# Issue Workflow

```text
Issue
→ Todo
→ Doing
→ Review
→ Done
```

---

# Daily Workflow

## 1. Select issue

Example:

```text
[AUTH] Configure Google authentication
```

---

## 2. Move card

```text
Todo → Doing
```

---

## 3. Create branch

```bash
git checkout develop
git pull
git checkout -b feature/google-auth
```

---

## 4. Develop

---

## 5. Commit

```bash
git add -- path/to/changed-file
git diff --cached --check
git commit -m "feat: configure Google authentication"
```

---

## 6. Push

```bash
git push origin feature/google-auth
```

---

## 7. Open PR

---

## 8. Move card

```text
Doing → Review
```

---

## 9. Merge PR

---

## 10. Move card

```text
Review → Done
```

---

# Label Conventions

## Priority

### P0

Critical / blocks progress

### P1

Important for MVP

### P2

Future improvements

---

## Type

```text
feature
bug
security
infra
docs
refactor
```

---

## Areas

```text
auth
ui
backend
database
finance
deploy
open-finance
investments
```

---

# Architecture Conventions

## Stack

* Next.js
* TypeScript
* TailwindCSS
* shadcn/ui
* Supabase
* Vercel

---

## UI Components

Generic reusable UI:

```text
src/components/ui
```

---

## Feature-specific components

```text
src/components/<feature>
```

---

## Never commit

```text
.next
node_modules
.env.local
```

---

# Security Rules

* Never expose service_role keys
* Always use RLS
* Prefer Server Components
* Validate sensitive operations server-side
* Never trust frontend-only validation

---

# Design Principles

* Minimalist fintech UI
* Dark mode first
* Enterprise aesthetic
* Clean spacing
* Strong typography
* Avoid visual noise

---

# Important Rules

## One branch = one responsibility

GOOD:

```text
feature/google-auth
```

BAD:

```text
feature/auth-dashboard-finance-stripe
```

---

## Keep branches small

Prefer:

* fast merges
* isolated features
* incremental progress

---

## Never work directly on main

Always:

```text
feature/* → develop → main
```

---

# Current Sprint

## Sprint 1 — Auth Foundation

### Goals

* Supabase setup
* Google authentication
* Session persistence
* Protected routes
* Initial deployment

---

# MVP Philosophy

Focus first on:

* architecture
* security
* scalability
* consistency

Before:

* complex dashboards
* AI features
* Open Finance
* advanced analytics
