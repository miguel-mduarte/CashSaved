import { Sidebar } from "./sidebar";
import { Header } from "./header";

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    id: string;
    email: string;
    name?: string | null;
    avatarUrl?: string | null;
    createdAt?: string | null;
  };
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          userId={user.id}
          email={user.email}
          name={user.name}
          avatarUrl={user.avatarUrl}
          createdAt={user.createdAt}
        />
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
