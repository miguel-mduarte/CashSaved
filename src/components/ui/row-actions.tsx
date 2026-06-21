"use client";

import { useState } from "react";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type RowActionsProps = {
  menuLabel: string;
  editTitle: string;
  editDescription?: string;
  // Aceita ReactNode (legado) ou função render-prop que recebe `onClose` para
  // fechar o diálogo de edição imediatamente (usado pelo Optimistic UI).
  editForm: React.ReactNode | ((onClose: () => void) => React.ReactNode);
  deleteTitle: string;
  deleteDescription: React.ReactNode;
  // `onDelete` tem prioridade: fecha o diálogo e chama o handler optimistic.
  // Quando ausente, usa o fluxo legado com form + action.
  onDelete?: () => void;
  deleteAction?: (formData: FormData) => void | Promise<void>;
  deleteId?: string;
  deleteConfirmLabel?: string;
};

export function RowActions({
  menuLabel,
  editTitle,
  editDescription,
  editForm,
  deleteTitle,
  deleteDescription,
  onDelete,
  deleteAction,
  deleteId,
  deleteConfirmLabel = "Excluir",
}: RowActionsProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const resolvedEditForm =
    typeof editForm === "function"
      ? editForm(() => setEditOpen(false))
      : editForm;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={menuLabel}
          >
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            <Trash2 />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTitle}</DialogTitle>
            {editDescription ? (
              <DialogDescription>{editDescription}</DialogDescription>
            ) : null}
          </DialogHeader>
          {resolvedEditForm}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{deleteDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            {onDelete ? (
              <AlertDialogAction
                className="bg-destructive"
                onClick={() => {
                  setDeleteOpen(false);
                  onDelete();
                }}
              >
                {deleteConfirmLabel}
              </AlertDialogAction>
            ) : (
              <form action={deleteAction} className="contents">
                <input type="hidden" name="id" value={deleteId} />
                <AlertDialogAction type="submit" className="bg-destructive">
                  {deleteConfirmLabel}
                </AlertDialogAction>
              </form>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
