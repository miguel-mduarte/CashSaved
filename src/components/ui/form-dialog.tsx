"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type FormDialogProps = {
  title: string;
  description?: string;
  // Gatilho (geralmente um Button). Renderizado via asChild.
  trigger: React.ReactNode;
  // Conteúdo do diálogo — normalmente um formulário `embedded` (sem Card).
  children: React.ReactNode;
};

// Abre um formulário on-demand em Dialog, liberando a tela para a listagem.
// Server Actions que redirecionam ao concluir fecham o diálogo naturalmente.
export function FormDialog({
  title,
  description,
  trigger,
  children,
}: FormDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
