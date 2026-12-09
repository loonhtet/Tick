import { Sidebar } from "@/components/Sidebar";
import { Suspense, type ReactNode } from "react";
import { requirePageUser } from "@/lib/auth/server";
import { MobileMenuProvider } from "@/components/MobileMenuContext";

async function AuthenticatedApp({ children }: { children: ReactNode }) {
  const user = await requirePageUser();
  return (
    <MobileMenuProvider>
      <div className="flex h-dvh min-h-0 min-w-0 flex-col overflow-hidden md:flex-row">
        <Sidebar projectRoot={process.cwd()} user={user} />
        <div className="tick-panel flex min-h-0 min-w-0 flex-1 flex-col shadow-panel md:my-3 md:mr-3 md:rounded-[2rem] md:border md:border-outline">
          {children}
        </div>
      </div>
    </MobileMenuProvider>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthenticatedApp>{children}</AuthenticatedApp>
    </Suspense>
  );
}
