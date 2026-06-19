import {
  LayoutDashboard,
  ArrowLeftRight,
  CalendarClock,
  Tags,
  TrendingUp,
  PiggyBank,
  Upload,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const navItems: NavItem[] = [
  { label: "Visão geral", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transações", href: "/dashboard/transactions", icon: ArrowLeftRight },
  { label: "Previsão", href: "/dashboard/forecast", icon: CalendarClock },
  { label: "Categorias", href: "/dashboard/categories", icon: Tags },
  { label: "Investimentos", href: "/dashboard/investments", icon: TrendingUp },
  { label: "Contas", href: "/dashboard/accounts", icon: PiggyBank },
  { label: "Importar", href: "/dashboard/import", icon: Upload },
  { label: "Configurações", href: "/dashboard/settings", icon: Settings },
];
