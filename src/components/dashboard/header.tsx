import { MobileSidebar } from "./mobile-sidebar";
import { UserMenu } from "./user-menu";

interface HeaderProps {
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
}

export function Header({ email, name, avatarUrl }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur md:px-6">
      <MobileSidebar />
      <div className="ml-auto flex items-center gap-2">
        <UserMenu email={email} name={name} avatarUrl={avatarUrl} />
      </div>
    </header>
  );
}
