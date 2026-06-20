import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";

type CollapsibleSectionProps = {
  title: string;
  // Indicador opcional não-interativo exibido no cabeçalho (ex.: contagem,
  // total). Evitar elementos clicáveis aqui: o cabeçalho inteiro alterna a seção.
  indicator?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
};

// Card "fechado" no padrão de bancos digitais: mostra só o título (e um resumo
// opcional) e expande ao tocar. Usa <details>/<summary> nativo — zero JS, SSR.
export function CollapsibleSection({
  title,
  indicator,
  defaultOpen = false,
  children,
}: CollapsibleSectionProps) {
  return (
    <Card className="py-0">
      <details open={defaultOpen} className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-4 [&::-webkit-details-marker]:hidden">
          <span className="font-heading text-base font-medium">{title}</span>
          <span className="flex items-center gap-3 text-sm text-muted-foreground">
            {indicator}
            <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
          </span>
        </summary>
        <div className="px-6 pb-6 pt-1">{children}</div>
      </details>
    </Card>
  );
}
