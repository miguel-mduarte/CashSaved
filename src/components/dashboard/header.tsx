import { MobileHeaderNav } from "./mobile-header-nav";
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
      <MobileHeaderNav />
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
