> Planejamento histórico. Veja [estado implementado](DOCUMENTACAO.md) e [prioridades atuais](docs/backlog.md).

# Optimistic UI no Ponk

## O que é

Ao invés de esperar o servidor confirmar antes de atualizar a tela, a UI atualiza **imediatamente** e o servidor persiste em background. Se der erro, o estado reverte automaticamente com um toast de aviso.

```
Antes:   Clique → espera 1-2s → UI atualiza
Depois:  Clique → UI atualiza → servidor persiste (~300ms depois, invisível)
```

---

## Arquitetura adotada

**Server actions sem redirect** — variantes que retornam `{ ok: boolean }` em vez de chamar `redirect()`.

**`useOptimistic` do React 19** — mantém uma cópia local do estado que mostra a mudança imediatamente enquanto a transition está pendente. Quando a transition termina:
- Se o servidor confirmou (`revalidatePath` atualizou os props): estado optimistic descartado, dado real assume.
- Se deu erro (props não mudaram): estado optimistic **revertido automaticamente**.

**`useTransition`** — envolve a server action para que o React saiba que é uma operação de background. A UI não trava.

**`sonner` (toast)** — feedback de erro no canto inferior direito quando a ação falha e reverte.

---

## O que já foi implementado ✅

### Transações — `src/actions/transactions.ts`
Adicionadas 4 server actions sem redirect:
- `deleteTransactionById(id)` → `{ ok: boolean }`
- `bulkDeleteTransactionsByIds(ids[])` → `{ ok: boolean }`
- `createTransactionAction(formData)` → `{ ok: boolean }`
- `updateTransactionAction(formData)` → `{ ok: boolean }`

### RowActions — `src/components/ui/row-actions.tsx`
- **`onDelete?: () => void`** — quando presente, fecha o dialog de confirmação e chama o handler optimistic em vez de submeter o form.
- **`editForm`** agora aceita `ReactNode | ((onClose: () => void) => ReactNode)` — a função render-prop fecha o dialog de edição imediatamente via callback.

### TransactionList — `src/components/transactions/transaction-list.tsx`
- `useOptimistic` com reducer para `delete` e `bulk-delete`.
- `handleDelete(id)`: dispara `dispatchOptimistic` + `deleteTransactionById` dentro de `startTransition`. Row some instantaneamente.
- `handleBulkDelete()`: fecha dialog + sai do modo seleção + `dispatchOptimistic` + `bulkDeleteTransactionsByIds`. Rows somem instantaneamente.
- `editForm` como render prop: `(onClose) => <EditTransactionForm onSuccess={onClose} />`.
- Bulk delete virou `AlertDialogAction` com `onClick` (sem form).

### EditTransactionForm — `src/components/transactions/edit-transaction-form.tsx`
- `onSuccess?: () => void` — quando presente, usa `onSubmit` em vez de `action`.
- Dialog fecha **antes** de `updateTransactionAction` rodar. Row atualiza após `revalidatePath` (~300ms).

### TransactionForm — `src/components/transactions/transaction-form.tsx`
- `onSuccess?: () => void` — quando presente, usa `onSubmit` em vez de `action`.
- Dialog fecha **antes** de `createTransactionAction` rodar. Row aparece após `revalidatePath` (~300ms).

### NewTransactionDialog — `src/components/transactions/new-transaction-dialog.tsx`
- Virou dialog controlado com `useState(false)`.
- Passa `onSuccess={() => setOpen(false)}` para `TransactionForm`.

### Root layout — `src/app/layout.tsx`
- `<Toaster richColors position="bottom-right" />` adicionado.

---

## Resultado UX atual

| Operação | Antes | Depois |
|---|---|---|
| Excluir transação | Dialog trava 1s → row some | Dialog fecha + row some **instantaneamente** |
| Excluir múltiplas | Dialog trava 1s → rows somem | Dialog fecha + rows somem **instantaneamente** |
| Editar transação | Dialog trava 1s → fecha | Dialog fecha **instantaneamente**, row atualiza em ~300ms |
| Criar transação | Dialog trava 1s → fecha | Dialog fecha **instantaneamente**, row aparece em ~300ms |

---

## O que falta para cobertura 100% ❌

### 1. Criar/editar transação — full optimistic (row imediato)
**O que falta:** hoje o create/edit fecha o dialog na hora mas a row só aparece/atualiza depois do `revalidatePath` (~300ms). Para aparecer instantaneamente, precisaria:
- `createTransactionAction` retornar o objeto `Transaction` completo (com `id`, `created_at`, etc.)
- `TransactionList` receber callback `onTransactionCreated` do page
- Ou mover `NewTransactionDialog` para dentro de `TransactionList` (para ter acesso ao `dispatchOptimistic`)
- Para edit: construir o objeto parcial a partir do FormData client-side e fazer `dispatchOptimistic({ type: 'update', ... })`

**Complexidade:** média — requer refatorar onde o dialog é renderizado.

---

### 2. Contas bancárias — `src/components/accounts/account-list.tsx`
**O que falta:**
- Server actions sem redirect: `deleteAccountById`, `bulkDeleteAccountsByIds`, `updateAccountAction`
- `AccountList` com `useOptimistic` para delete/bulk-delete
- `EditAccountForm` com `onSuccess` para fechar dialog imediatamente

**Arquivos:** `src/actions/accounts.ts`, `src/components/accounts/account-list.tsx`

---

### 3. Cartões de crédito — `src/components/accounts/credit-card-list.tsx`
**O que falta:** mesmo padrão das contas.
- `deleteCreditCardById`, `bulkDeleteCreditCardsByIds`, `updateCreditCardAction`
- `CreditCardList` com `useOptimistic`
- `EditCreditCardForm` com `onSuccess`

**Arquivos:** `src/actions/accounts.ts`, `src/components/accounts/credit-card-list.tsx`

---

### 4. Categorias — `src/components/categories/category-list.tsx`
**O que falta:**
- `deleteCategoryById`, `bulkDeleteCategoriesByIds`, `updateCategoryAction`
- `CategoryList` com `useOptimistic`
- Form de edição com `onSuccess`

**Arquivos:** `src/actions/categories.ts`, `src/components/categories/category-list.tsx`

---

### 5. Planejamentos (Forecast) — `src/components/forecast/planned-expenses-list.tsx`
**O que falta:**
- Server actions sem redirect para delete/edit de planejamentos
- `PlannedExpensesList` com `useOptimistic`
- Form de edição com `onSuccess`

**Arquivos:** `src/actions/forecast.ts` (ou similar), `src/components/forecast/planned-expenses-list.tsx`

---

### 6. Criar conta / cartão — dialogs de criação
**O que falta:** os forms de criação de conta e cartão ainda redirecionam (ou travam até o servidor confirmar).
- `AccountForm` com `onSuccess`
- `CreditCardForm` com `onSuccess`
- Dialogs controlados (como `NewTransactionDialog`)

---

## Padrão a seguir para implementar o que falta

```ts
// 1. Server action sem redirect (em actions/*)
export async function deleteEntityById(id: string): Promise<{ ok: boolean }> {
  if (!isUuid(id)) return { ok: false };
  const { supabase, user } = await getAuthenticatedContext();
  const { count, error } = await supabase
    .from("entities").delete({ count: "exact" })
    .eq("id", id).eq("user_id", user.id);
  if (error || !count) return { ok: false };
  revalidatePath("/dashboard/...");
  return { ok: true };
}
```

```tsx
// 2. useOptimistic na lista (em components/*/entity-list.tsx)
const [optimisticItems, dispatch] = useOptimistic(items, (state, action) => {
  if (action.type === "delete") return state.filter(i => i.id !== action.id);
  return state;
});

function handleDelete(id: string) {
  startTransition(async () => {
    dispatch({ type: "delete", id });
    const result = await deleteEntityById(id);
    if (!result.ok) toast.error("Não foi possível excluir.");
  });
}
```

```tsx
// 3. RowActions com onDelete (sem mudança no componente RowActions)
<RowActions
  onDelete={() => handleDelete(entity.id)}
  editForm={(onClose) => <EditForm entity={entity} onSuccess={onClose} />}
  // deleteAction e deleteId não precisam mais
  ...
/>
```

```tsx
// 4. Form de edição com onSuccess
function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  if (!onSuccess) return;
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  onSuccess(); // Fecha dialog imediatamente
  startTransition(async () => {
    const result = await updateEntityAction(formData);
    if (!result.ok) toast.error("Não foi possível atualizar.");
  });
}
```
