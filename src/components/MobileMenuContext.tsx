"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type Ctx = { open: boolean; setOpen: (v: boolean) => void };
const MobileMenuContext = createContext<Ctx | null>(null);

export function MobileMenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <MobileMenuContext.Provider value={{ open, setOpen }}>
      {children}
    </MobileMenuContext.Provider>
  );
}

export function useMobileMenu() {
  const ctx = useContext(MobileMenuContext);
  if (!ctx) return { open: false, setOpen: () => {} };
  return ctx;
}

export function MobileMenuButton({ className = "" }: { className?: string }) {
  const { setOpen } = useMobileMenu();
  return (
    <button
      type="button"
      aria-label="Open menu"
      aria-controls="mobile-drawer"
      onClick={() => setOpen(true)}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-control hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted md:hidden ${className}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
}
