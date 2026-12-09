"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArchiveIcon } from "./icons/archive";
import { TrashIcon } from "./icons/trash";
import { ConfirmDialog } from "./ConfirmDialog";
import { AnimatePresence } from "motion/react";
import { MobileMenuButton } from "./MobileMenuContext";

const TaskDetailDrawer = dynamic(() => import("./TaskDetailDrawer").then((module) => module.TaskDetailDrawer));

export interface ArchivedTodo {
  id: number;
  title: string;
  completed: boolean;
  updatedAt: string;
}

export function ArchivedList({ initialTodos }: { initialTodos: ArchivedTodo[] }) {
  const router = useRouter();
  const [todos, setTodos] = useState<ArchivedTodo[]>(initialTodos);
  const [error, setError] = useState<string | null>(null);
  const [selectedTodoId, setSelectedTodoId] = useState<number | null>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [pending, setPending] = useState<
    { kind: "restore" | "delete"; todo: ArchivedTodo } | null
  >(null);
  const mutatingRef = useRef(false);

  const fetchArchived = useCallback(async () => {
    if (mutatingRef.current) return;
    try {
      const res = await fetch("/api/todos?filter=archived", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { todos: ArchivedTodo[] };
      if (!mutatingRef.current) setTodos(data.todos);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (selectedTodoId !== null) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void fetchArchived();
    }, 2500);
    const onFocus = () => void fetchArchived();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchArchived, selectedTodoId]);

  const closeDetails = useCallback(() => {
    setSelectedTodoId(null);
    void fetchArchived();
    requestAnimationFrame(() => drawerTriggerRef.current?.focus());
  }, [fetchArchived]);

  const handleDetailsSaved = useCallback((todo: ArchivedTodo) => {
    setTodos((previous) => previous.map((item) => item.id === todo.id ? { ...item, ...todo } : item));
  }, []);

  async function handleRestore(id: number) {
    setError(null);
    mutatingRef.current = true;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: false }),
      });
      if (!res.ok) throw new Error("Failed to restore task.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore task.");
    } finally {
      mutatingRef.current = false;
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    mutatingRef.current = true;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      const res = await fetch(`/api/todos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete task.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
    } finally {
      mutatingRef.current = false;
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-10 pb-10 sm:px-6 sm:pt-16">
      <header className="mb-7 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Archived</h1>
          <p className="mt-2 text-sm text-muted">
            {todos.length === 0
              ? "Archived tasks appear here."
              : `${todos.length} archived ${todos.length === 1 ? "task" : "tasks"}`}
          </p>
        </div>
        <MobileMenuButton />
      </header>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {todos.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Image
            src="/illustrations/empty.svg"
            alt=""
            width={220}
            height={220}
            priority
            className="mb-5 h-auto w-52 select-none opacity-60"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <h2 className="text-lg font-medium text-foreground">Nothing archived</h2>
          <p className="mt-2 max-w-72 text-sm leading-relaxed text-muted">
            When you archive a task it will land here, out of your active lists but still recoverable.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="group flex items-center gap-3 rounded-2xl bg-control px-4 py-4 sm:px-5"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-outline-strong text-muted"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="4" rx="1" />
                  <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
                </svg>
              </span>
              <button
                type="button"
                onClick={(event) => {
                  drawerTriggerRef.current = event.currentTarget;
                  setSelectedTodoId(todo.id);
                }}
                aria-label={`Open details for "${todo.title}"`}
                aria-haspopup="dialog"
                title="Open task details"
                className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted"
              >
                <span className={`block truncate text-sm ${todo.completed ? "text-muted line-through" : "text-foreground"}`}>{todo.title}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  Archived {new Date(todo.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPending({ kind: "restore", todo })}
                  aria-label={`Restore "${todo.title}"`}
                  title="Restore"
                  className="rounded-lg p-1.5 text-muted opacity-60 transition hover:bg-surface hover:text-foreground group-hover:opacity-100"
                >
                  <ArchiveIcon size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPending({ kind: "delete", todo })}
                  aria-label={`Delete "${todo.title}"`}
                  title="Delete"
                  className="rounded-lg p-1.5 text-muted opacity-60 transition hover:bg-surface hover:text-red-600 group-hover:opacity-100 dark:hover:text-red-400"
                >
                  <TrashIcon size={15} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {selectedTodoId !== null && (
          <Suspense key={selectedTodoId} fallback={null}>
            <TaskDetailDrawer todoId={selectedTodoId} onClose={closeDetails} onSaved={handleDetailsSaved} />
          </Suspense>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === "delete" ? "Delete task?" : "Restore task?"}
        message={
          pending?.kind === "delete"
            ? `"${pending.todo.title}" will be permanently removed. This can't be undone.`
            : pending?.kind === "restore"
              ? `"${pending.todo.title}" will move back into your active lists.`
              : ""
        }
        confirmLabel={pending?.kind === "delete" ? "Delete" : "Restore"}
        tone={pending?.kind === "delete" ? "danger" : "neutral"}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          const { kind, todo } = pending;
          setPending(null);
          if (kind === "delete") void handleDelete(todo.id);
          else void handleRestore(todo.id);
        }}
      />
    </main>
  );
}
