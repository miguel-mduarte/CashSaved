import Link from "next/link";
import { CashSavedIcon } from "@/components/brand/cashsaved-icon";

export function SidebarBrand() {
  return (
    <Link
      href="/dashboard"
      className="flex h-16 items-center gap-2 border-b px-6"
    >
      <CashSavedIcon className="text-primary" />
      <span className="font-semibold tracking-tight">CashSaved</span>
    </Link>
  );
}
