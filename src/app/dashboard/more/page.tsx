import Link from "next/link";
import { ChevronRight, LifeBuoy, Settings, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { secondaryNavItems } from "@/components/dashboard/nav-items";

type HubItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  description?: string;
};

const accountItems: HubItem[] = [
  {
    label: "Configurações",
    href: "/dashboard/settings",
    icon: Settings,
    description: "Preferências da conta",
  },
  {
    label: "Ajuda",
    href: "/dashboard/help",
    icon: LifeBuoy,
    description: "Suporte e perguntas frequentes",
  },
];

const groups: { title: string; items: HubItem[] }[] = [
  { title: "Gerenciar", items: secondaryNavItems },
  { title: "Conta", items: accountItems },
];

export default function MorePage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Mais</h1>
        <p className="text-sm text-muted-foreground">
          Contas, categorias, importação e configurações.
        </p>
      </div>

      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-2">
          <h2 className="px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {group.title}
          </h2>
          <Card className="py-2">
            <ul className="divide-y divide-border">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-accent"
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted/40 text-primary">
                        <Icon className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">{item.label}</div>
                        {item.description ? (
                          <div className="text-xs text-muted-foreground">
                            {item.description}
                          </div>
                        ) : null}
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      ))}
    </div>
  );
}
