import Link from "next/link";
import { CashSavedIcon } from "@/components/brand/cashsaved-icon";
import { UserMenu } from "./user-menu";

interface HeaderProps {
  userId: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
  createdAt?: string | null;
}

export function Header({
  userId,
  email,
  name,
  avatarUrl,
  createdAt,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur md:px-6">
      {/* Brand no mobile (a sidebar do desktop já exibe a marca). A navegação
          mobile fica na bottom tab bar, não mais em um menu hambúrguer. */}
      <Link href="/dashboard" className="flex items-center gap-2 md:hidden">
        <CashSavedIcon className="text-primary" />
        <span className="font-semibold tracking-tight">CashSaved</span>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        <UserMenu
          userId={userId}
          email={email}
          name={name}
          avatarUrl={avatarUrl}
          createdAt={createdAt}
        />
      </div>
    </header>
  );
}
