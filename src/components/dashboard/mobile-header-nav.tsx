"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { CashSavedIcon } from "@/components/brand/cashsaved-icon";
import { primaryNavItems } from "./nav-items";

const secondaryPrefixes = primaryNavItems.flatMap(
  (item) => item.matchPrefixes ?? []
);

export function MobileHeaderNav() {
  const pathname = usePathname();
  const router = useRouter();

  const isSecondary = secondaryPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );

  if (isSecondary) {
    return (
      <button
        type="button"
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm font-medium text-foreground md:hidden"
        aria-label="Voltar"
      >
        <ChevronLeft className="size-5" />
        <span>Voltar</span>
      </button>
    );
  }

  return (
    <Link href="/dashboard" className="flex items-center gap-2 md:hidden">
      <CashSavedIcon className="text-primary" />
      <span className="font-semibold tracking-tight">Ponk</span>
    </Link>
  );
}
