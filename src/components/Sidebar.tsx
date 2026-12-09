"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { SettingsIcon, type SettingsIconHandle } from "./icons/settings";
import { CircleCheckIcon, type CircleCheckIconHandle } from "./icons/circle-check";
import { ArchiveIcon, type ArchiveIconHandle } from "./icons/archive";
import { SettingsDialog } from "./SettingsDialog";
import { Wordmark } from "./Wordmark";
import { useMobileMenu } from "./MobileMenuContext";

type User = { name: string; email: string };

export function Sidebar({ projectRoot, user }: { projectRoot: string; user: User }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { open: drawerOpen, setOpen: setDrawerOpen } = useMobileMenu();
  const settingsIconRef = useRef<SettingsIconHandle>(null);
  const todosIconRef = useRef<CircleCheckIconHandle>(null);
  const archiveIconRef = useRef<ArchiveIconHandle>(null);
  const settingsRef = useRef<HTMLDialogElement>(null);

  const onTodos = pathname === "/app/todo";
  const onArchived = pathname === "/app/todo/archived";

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const navContent = (variant: "desktop" | "mobile") => {
    const isDesktop = variant === "desktop";
    const collapsedDesktop = isDesktop && collapsed;
    const labelHidden = isDesktop
      ? `overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none ${collapsedDesktop ? "md:max-w-0 md:opacity-0" : "md:max-w-40 md:opacity-100"}`
      : "";

    return (
      <>
        <nav
          id={isDesktop ? "sidebar-navigation" : undefined}
          aria-label="Main navigation"
          className="flex-1 w-full space-y-1"
        >
          <Link
            href="/app/todo"
            aria-current={onTodos ? "page" : undefined}
            title="Todos"
            aria-label="Todos"
            onMouseEnter={() => todosIconRef.current?.startAnimation()}
            onMouseLeave={() => todosIconRef.current?.stopAnimation()}
            onFocus={() => todosIconRef.current?.startAnimation()}
            onBlur={() => todosIconRef.current?.stopAnimation()}
            className={`flex h-11 items-center gap-3 overflow-hidden rounded-2xl text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted ${
              isDesktop
                ? "md:grid md:grid-cols-[54px_1fr] md:gap-0 md:px-0"
                : "px-3"
            } ${
              onTodos
                ? "border border-outline bg-control shadow-sm hover:bg-control-hover"
                : "border border-transparent text-muted hover:bg-control hover:text-foreground"
            }`}
          >
            <CircleCheckIcon ref={todosIconRef} size={20} aria-hidden="true" className="shrink-0 justify-self-center" />
            <span className={labelHidden}>Todos</span>
          </Link>
          <Link
            href="/app/todo/archived"
            aria-current={onArchived ? "page" : undefined}
            title="Archived"
            aria-label="Archived"
            onMouseEnter={() => archiveIconRef.current?.startAnimation()}
            onMouseLeave={() => archiveIconRef.current?.stopAnimation()}
            onFocus={() => archiveIconRef.current?.startAnimation()}
            onBlur={() => archiveIconRef.current?.stopAnimation()}
            className={`flex h-11 items-center gap-3 overflow-hidden rounded-2xl text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted ${
              isDesktop
                ? "md:grid md:grid-cols-[54px_1fr] md:gap-0 md:px-0"
                : "px-3"
            } ${
              onArchived
                ? "border border-outline bg-control shadow-sm hover:bg-control-hover"
                : "border border-transparent text-muted hover:bg-control hover:text-foreground"
            }`}
          >
            <ArchiveIcon ref={archiveIconRef} size={20} aria-hidden="true" className="shrink-0 justify-self-center" />
            <span className={labelHidden}>Archived</span>
          </Link>
        </nav>

        {isDesktop && (
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="sidebar-navigation"
            className={`h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-250 ease-in-out motion-reduce:transition-none hover:bg-control hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted inline-flex ${collapsed ? "md:self-center" : "md:absolute md:right-3 md:top-5.5"}`}
          >
            <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <path d="M9 3v18" />
              <path d={collapsed ? "m13 9 3 3-3 3" : "m16 9-3 3 3 3"} />
            </svg>
          </button>
        )}

        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          aria-haspopup="dialog"
          onClick={() => settingsRef.current?.showModal()}
          onMouseEnter={() => settingsIconRef.current?.startAnimation()}
          onMouseLeave={() => settingsIconRef.current?.stopAnimation()}
          onFocus={() => settingsIconRef.current?.startAnimation()}
          onBlur={() => settingsIconRef.current?.stopAnimation()}
          className={`flex h-12 w-full shrink-0 items-center gap-3 overflow-hidden rounded-2xl text-sm text-muted transition hover:bg-control hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted ${
            isDesktop
              ? "md:grid md:grid-cols-[56px_1fr] md:gap-0 md:px-0 py-3"
              : "px-3"
          }`}
        >
          <SettingsIcon ref={settingsIconRef} size={20} aria-hidden="true" className="shrink-0 justify-self-center" />
          <span className={isDesktop ? `hidden overflow-hidden whitespace-nowrap text-left transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none md:block ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-40 md:opacity-100"}` : ""}>
            Settings
          </span>
        </button>

        <div
          aria-label={`Signed in as ${user.name}`}
          title={user.email}
          className={`flex items-center gap-3 rounded-2xl bg-surface py-2.5 ${isDesktop ? "md:mt-1 md:gap-0" : "px-2"}`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center md:mx-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-control text-muted">
              <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20a7 7 0 0 1 14 0" />
              </svg>
            </div>
          </div>
          <div
            className={
              isDesktop
                ? `hidden min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none md:block ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-44 md:opacity-100"}`
                : "min-w-0 flex-1 overflow-hidden"
            }
          >
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
          </div>
        </div>
      </>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Mobile drawer (right side) */}
      <AnimatePresence>
        {drawerOpen && (
          <div id="mobile-drawer" className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.button
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            />
            <motion.aside
              className="absolute inset-y-0 right-0 flex w-72 max-w-[85%] flex-col gap-3 bg-background px-3 py-5 shadow-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 42 }}
            >
              <div className="flex items-center justify-between pr-1">
                <Link href="/app/todo" aria-label="Tick home" className="flex h-10 items-center rounded-lg px-2">
                  <Wordmark className="text-3xl" />
                </Link>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setDrawerOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-control hover:text-foreground"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
              {navContent("mobile")}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <aside
        data-sidebar-collapsed={collapsed}
        className={`relative hidden shrink-0 md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:items-stretch md:gap-3 md:px-3 md:py-5 transition-[width] duration-250 ease-in-out motion-reduce:transition-none ${collapsed ? "md:w-20" : "md:w-60"}`}
      >
        <div className="flex items-center gap-2 md:h-10 md:shrink-0 md:items-start">
          <Link
            href="/app/todo"
            aria-label="Tick home"
            className="flex h-10 items-center overflow-hidden rounded-lg px-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-muted md:px-4"
          >
            <Wordmark
              className={`overflow-hidden text-3xl transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-24 md:opacity-100"}`}
            />
          </Link>
        </div>
        {navContent("desktop")}
      </aside>

      <SettingsDialog dialogRef={settingsRef} projectRoot={projectRoot} />
    </MotionConfig>
  );
}
