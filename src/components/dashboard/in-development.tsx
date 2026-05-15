import { Construction } from "lucide-react";

interface InDevelopmentProps {
  title: string;
  description?: string;
}

export function InDevelopment({ title, description }: InDevelopmentProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Construction className="size-7" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          {description ?? "Esta funcionalidade está em desenvolvimento e estará disponível em breve."}
        </p>
      </div>
    </div>
  );
}
