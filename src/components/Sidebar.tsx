"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import { SettingsIcon, type SettingsIconHandle } from "./icons/settings";
import { CircleCheckIcon, type CircleCheckIconHandle } from "./icons/circle-check";
import { ArchiveIcon, type ArchiveIconHandle } from "./icons/archive";
import { SettingsDialog } from "./SettingsDialog";
import { Wordmark } from "./Wordmark";
import { signOutAction } from "@/lib/auth/actions";

export function Sidebar({ projectRoot, user }: { projectRoot: string; user: { name: string; email: string } }) {
  const pathname = usePathname();
  const [logoutState, logoutAction, loggingOut] = useActionState(signOutAction, null);
  const [collapsed, setCollapsed] = useState(false);
  const settingsIconRef = useRef<SettingsIconHandle>(null);
  const todosIconRef = useRef<CircleCheckIconHandle>(null);
  const archiveIconRef = useRef<ArchiveIconHandle>(null);
  const settingsRef = useRef<HTMLDialogElement>(null);

  const onTodos = pathname === "/app/todo";
  const onArchived = pathname === "/app/todo/archived";

  return (
    <MotionConfig reducedMotion="user">
    <aside data-sidebar-collapsed={collapsed} className={`flex shrink-0 items-center gap-4 px-4 py-3 md:sticky md:top-0 md:h-dvh transition-[width] duration-250 ease-in-out motion-reduce:transition-none md:flex-col md:items-stretch md:gap-3 md:px-3 md:py-5 ${collapsed ? "md:w-20" : "md:w-60"}`}>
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

      <nav id="sidebar-navigation" aria-label="Main navigation" className="flex-1 md:w-full md:space-y-1">
        <Link
          href="/app/todo"
          aria-current={onTodos ? "page" : undefined}
          title="Todos"
          aria-label="Todos"
          onMouseEnter={() => todosIconRef.current?.startAnimation()}
          onMouseLeave={() => todosIconRef.current?.stopAnimation()}
          onFocus={() => todosIconRef.current?.startAnimation()}
          onBlur={() => todosIconRef.current?.stopAnimation()}
          className={`flex h-11 items-center gap-3 overflow-hidden rounded-2xl px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted md:grid md:grid-cols-[54px_1fr] md:gap-0 md:px-0 ${onTodos ? "border border-outline bg-control shadow-sm hover:bg-control-hover" : "border border-transparent text-muted hover:bg-control hover:text-foreground"}`}
        >
          <CircleCheckIcon ref={todosIconRef} size={20} aria-hidden="true" className="shrink-0 justify-self-center" />
          <span className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-40 md:opacity-100"}`}>Todos</span>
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
          className={`flex h-11 items-center gap-3 overflow-hidden rounded-2xl px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted md:grid md:grid-cols-[54px_1fr] md:gap-0 md:px-0 ${onArchived ? "border border-outline bg-control shadow-sm hover:bg-control-hover" : "border border-transparent text-muted hover:bg-control hover:text-foreground"}`}
        >
          <ArchiveIcon ref={archiveIconRef} size={20} aria-hidden="true" className="shrink-0 justify-self-center" />
          <span className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-40 md:opacity-100"}`}>Archived</span>
        </Link>
      </nav>

      <button
        type="button"
        onClick={() => setCollapsed((value) => !value)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
        aria-controls="sidebar-navigation"
        className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-250 ease-in-out motion-reduce:transition-none hover:bg-control hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted md:inline-flex ${collapsed ? "md:self-center" : "md:absolute md:right-3 md:top-5.5"}`}
      >
        <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M9 3v18" />
          <path d={collapsed ? "m13 9 3 3-3 3" : "m16 9-3 3 3 3"} />
        </svg>
      </button>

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
        className="flex h-12 shrink-0 items-center gap-3 overflow-hidden rounded-2xl px-3 py-3 text-sm text-muted transition hover:bg-control hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted md:grid md:w-full md:grid-cols-[56px_1fr] md:gap-0 md:px-0"
      >
        <SettingsIcon ref={settingsIconRef} size={20} aria-hidden="true" className="shrink-0 justify-self-center" />
        <span className={`hidden overflow-hidden whitespace-nowrap text-left transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none md:block ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-40 md:opacity-100"}`}>Settings</span>
      </button>

      <div aria-label={`Signed in as ${user.name}`} title={user.email} className="flex items-center gap-3 md:mt-1 md:gap-0 md:rounded-2xl md:bg-surface md:py-2.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center md:mx-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-control text-muted">
            <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
          </div>
        </div>
        <div className={`hidden min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-250 ease-in-out motion-reduce:transition-none md:block ${collapsed ? "md:max-w-0 md:opacity-0" : "md:max-w-44 md:opacity-100"}`}>
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
        </div>
      </div>
      <form action={logoutAction}>
        <button type="submit" disabled={loggingOut} className="w-full rounded-xl px-3 py-2 text-sm text-muted transition hover:bg-control hover:text-foreground">{loggingOut ? "Logging out…" : "Log out"}</button>
        {logoutState?.error && <p role="alert" className="px-3 text-xs text-red-600 dark:text-red-400">{logoutState.error}</p>}
      </form>
      <SettingsDialog dialogRef={settingsRef} projectRoot={projectRoot} />
    </aside>
    </MotionConfig>
  );
}
