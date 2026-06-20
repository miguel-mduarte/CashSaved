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
  // Rótulo acessível do gatilho (ex.: "Ações de Mercado").
  menuLabel: string;
  editTitle: string;
  editDescription?: string;
  // Formulário de edição (com seus campos e botão de submit). Renderizado
  // dentro do Dialog. Dica: passe `key={entity.updated_at}` no RowActions para
  // que o Dialog feche ao concluir a edição (a action revalida e remonta).
  editForm: React.ReactNode;
  deleteTitle: string;
  deleteDescription: React.ReactNode;
  deleteAction: (formData: FormData) => void | Promise<void>;
  deleteId: string;
  deleteConfirmLabel?: string;
};

// Menu "três pontos" padrão para ações de linha: substitui os botões soltos de
// editar/excluir. Edição abre um Dialog; exclusão abre um AlertDialog.
export function RowActions({
  menuLabel,
  editTitle,
  editDescription,
  editForm,
  deleteTitle,
  deleteDescription,
  deleteAction,
  deleteId,
  deleteConfirmLabel = "Excluir",
}: RowActionsProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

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
          {editForm}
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
            <form action={deleteAction}>
              <input type="hidden" name="id" value={deleteId} />
              <AlertDialogAction type="submit" className="bg-destructive">
                {deleteConfirmLabel}
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
