import {
  Home,
  ArrowLeftRight,
  CalendarClock,
  Tags,
  TrendingUp,
  PiggyBank,
  Upload,
  LayoutGrid,
  Calculator,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  description?: string;
  // Rotas extras que também marcam este item como ativo (ex.: o hub "Mais"
  // agrega contas/categorias/importação que ficam fora da navegação primária).
  matchPrefixes?: string[];
};

// Navegação primária: bottom tab bar no mobile, topo da sidebar no desktop.
// Máximo de 5 destinos, no padrão de bancos digitais.
export const primaryNavItems: NavItem[] = [
  { label: "Início", href: "/dashboard", icon: Home },
  { label: "Transações", href: "/dashboard/transactions", icon: ArrowLeftRight },
  { label: "Previsão", href: "/dashboard/forecast", icon: CalendarClock },
  { label: "Investir", href: "/dashboard/investments", icon: TrendingUp },
  {
    label: "Mais",
    href: "/dashboard/more",
    icon: LayoutGrid,
    matchPrefixes: [
      "/dashboard/accounts",
      "/dashboard/categories",
      "/dashboard/import",
      "/dashboard/simulator",
      "/dashboard/settings",
      "/dashboard/help",
    ],
  },
];

// Destinos aninhados: acessíveis pelo hub "Mais" (mobile) e por uma seção
// dedicada na sidebar (desktop).
export const secondaryNavItems: NavItem[] = [
  {
    label: "Contas",
    href: "/dashboard/accounts",
    icon: PiggyBank,
    description: "Saldos, contas e cartões",
  },
  {
    label: "Categorias",
    href: "/dashboard/categories",
    icon: Tags,
    description: "Organize receitas e despesas",
  },
  {
    label: "Importar",
    href: "/dashboard/import",
    icon: Upload,
    description: "Extratos OFX, CSV e PDF",
  },
  {
    label: "Simulador",
    href: "/dashboard/simulator",
    icon: Calculator,
    description: "Simule compras parceladas",
  },
];

// Match exato para a raiz `/dashboard`; `startsWith` para o resto. Itens com
// `matchPrefixes` (ex.: "Mais") também ativam em rotas aninhadas.
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  const matches = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname.startsWith(href);

  return matches(item.href) || (item.matchPrefixes?.some(matches) ?? false);
}
