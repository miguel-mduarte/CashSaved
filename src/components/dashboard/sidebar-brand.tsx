import Link from "next/link";
import { Wallet } from "lucide-react";

export function SidebarBrand() {
  return (
    <Link
      href="/dashboard"
      className="flex h-16 items-center gap-2 border-b px-6"
    >
      <Wallet className="size-5 text-primary" />
      <span className="font-semibold tracking-tight">CashSaved</span>
    </Link>
  );
}
