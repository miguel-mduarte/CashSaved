"use client";

import {
  Globe,
  LayoutDashboard,
  Moon,
  Sun,
  Type,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTheme } from "@/components/theme/use-theme";
import { cn } from "@/lib/utils";

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-muted">
            <Icon className="size-4 text-muted-foreground" />
          </div>
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ComingSoonBadge() {
  return (
    <span className="inline-flex items-center rounded-2xl bg-muted px-2 py-0.5 text-xs text-muted-foreground">
      Em breve
    </span>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">
          Personalize sua experiência no Ponk.
        </p>
      </div>

      <SettingsSection
        icon={Sun}
        title="Aparência"
        description="Tema e visualização do app"
      >
        <div className="flex flex-col gap-3">
          <div className="text-sm font-medium">Tema</div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "flex-1 gap-2",
                theme === "light" && "border-primary bg-primary/5 text-primary"
              )}
              onClick={() => setTheme("light")}
            >
              <Sun className="size-4" />
              Claro
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "flex-1 gap-2",
                theme === "dark" && "border-primary bg-primary/5 text-primary"
              )}
              onClick={() => setTheme("dark")}
            >
              <Moon className="size-4" />
              Escuro
            </Button>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        icon={Globe}
        title="Idioma e região"
        description="Idioma, moeda e formato de data"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Idioma</div>
              <div className="text-xs text-muted-foreground">Português (Brasil)</div>
            </div>
            <ComingSoonBadge />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Moeda</div>
              <div className="text-xs text-muted-foreground">Real brasileiro (R$)</div>
            </div>
            <ComingSoonBadge />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Formato de data</div>
              <div className="text-xs text-muted-foreground">DD/MM/AAAA</div>
            </div>
            <ComingSoonBadge />
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        icon={Type}
        title="Acessibilidade"
        description="Tamanho de fonte e contraste"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Tamanho de fonte</div>
            <div className="text-xs text-muted-foreground">Padrão</div>
          </div>
          <ComingSoonBadge />
        </div>
      </SettingsSection>

      <SettingsSection
        icon={LayoutDashboard}
        title="Dashboard"
        description="Personalize o que é exibido na tela inicial"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Seções visíveis</div>
              <div className="text-xs text-muted-foreground">
                Escolha o que aparece no dashboard
              </div>
            </div>
            <ComingSoonBadge />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Ordem das seções</div>
              <div className="text-xs text-muted-foreground">
                Arraste para reordenar
              </div>
            </div>
            <ComingSoonBadge />
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
