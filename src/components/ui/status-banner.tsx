"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type StatusBannerProps = {
  message?: string;
  /** Variante visual: "success" usa cores de sucesso, "muted" é neutra. */
  variant?: "success" | "muted";
  /** Tempo em ms até o banner sumir sozinho. Padrão: 5000. */
  autoDismissMs?: number;
  className?: string;
  children?: React.ReactNode;
};

export function StatusBanner({
  message,
  variant = "muted",
  autoDismissMs = 5000,
  className,
  children,
}: StatusBannerProps) {
  const [visible, setVisible] = useState(true);
  const [lastMessage, setLastMessage] = useState(message);

  // Reinicia a visibilidade ao trocar a mensagem (padrão "ajustar estado no
  // render", em vez de setState dentro de um efeito).
  if (message !== lastMessage) {
    setLastMessage(message);
    setVisible(true);
  }

  useEffect(() => {
    if (!visible || !autoDismissMs) {
      return;
    }
    const timer = setTimeout(() => setVisible(false), autoDismissMs);
    return () => clearTimeout(timer);
  }, [visible, message, autoDismissMs]);

  if ((!message && !children) || !visible) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-3xl border px-4 py-3 text-sm",
        variant === "success"
          ? "border-success/40 bg-success/5 text-success"
          : "border-border bg-muted/40 text-muted-foreground",
        className
      )}
    >
      <div className="flex-1">{children ?? message}</div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => setVisible(false)}
        aria-label="Fechar"
        className="-mr-1 -mt-0.5 opacity-70 hover:opacity-100"
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
