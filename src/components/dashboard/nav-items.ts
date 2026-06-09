import {
  LayoutDashboard,
  ArrowLeftRight,
  Tags,
  TrendingUp,
  PiggyBank,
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
  { label: "Categorias", href: "/dashboard/categories", icon: Tags },
  { label: "Investimentos", href: "/dashboard/investments", icon: TrendingUp },
  { label: "Contas", href: "/dashboard/accounts", icon: PiggyBank },
  { label: "Configurações", href: "/dashboard/settings", icon: Settings },
];
