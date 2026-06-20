"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  primaryNavItems,
  secondaryNavItems,
  isNavItemActive,
  type NavItem,
} from "./nav-items";

interface SidebarNavProps {
  onNavigate?: () => void;
}

// No desktop o "Mais" não existe como destino — seus itens aninhados são
// listados em uma seção própria logo abaixo da navegação primária.
const primaryDesktopItems = primaryNavItems.filter(
  (item) => item.href !== "/dashboard/more"
);

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = isNavItemActive(pathname, item);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground"
        )}
      >
        <Icon className="size-4 shrink-0" />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <nav className="flex flex-col gap-1 p-3">
      {primaryDesktopItems.map(renderLink)}

      <div className="px-3 pb-1 pt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Mais
      </div>
      {secondaryNavItems.map(renderLink)}
    </nav>
  );
}
