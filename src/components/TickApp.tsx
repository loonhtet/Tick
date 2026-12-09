"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Link2, Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Maximize2Icon } from "./icons/maximize-2";
import { PlusIcon } from "./icons/plus";
import { ArchiveIcon } from "./icons/archive";
import { TrashIcon } from "./icons/trash";
import { LinkifiedText } from "./LinkifiedText";
import { ConfirmDialog } from "./ConfirmDialog";
import { RenameDialog } from "./RenameDialog";
import { DraggableTodoRow } from "./DraggableTodoRow";
import { moveTodo } from "@/lib/todo-order";
import { TaskCheckbox } from "./TaskCheckbox";
import { TaskListSkeleton } from "./TaskListSkeleton";
import { Spinner } from "./Spinner";
import { ProgressSummary } from "./ProgressSummary";
import { IntroGlow } from "./IntroGlow";
import { MobileMenuButton } from "./MobileMenuContext";
import { AnimatePresence, motion, Reorder, useReducedMotion } from "motion/react";

const TaskDetailDrawer = dynamic(() => import("./TaskDetailDrawer").then((module) => module.TaskDetailDrawer));

const MAX_PROJECTS = 5;

const taskPrompts = [
  "What needs your attention?",
  "What's your next step?",
  "Capture a quick reminder...",
  "Plan something for today...",
  "What would you like to finish?",
  "Add a small step forward...",
  "Remember something important...",
  "What can you tackle next?",
  "Turn a plan into a task...",
  "What's on your to-do list?",
];

export interface TodoItem {
  id: number;
  title: string;
  completed: boolean;
  projectId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectItem {
  id: number;
  name: string;
  position: number;
}

interface TickAppProps {
  initialProjects: ProjectItem[];
  initialProjectId: number;
  initialTodos: TodoItem[];
}

export function TickApp({ initialProjects, initialProjectId, initialTodos }: TickAppProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [activeProjectId, setActiveProjectId] = useState<number>(initialProjectId);
  const [todos, setTodos] = useState<TodoItem[]>(initialTodos);
  const [loadingTodos, setLoadingTodos] = useState(false);
  const todosLoadingStartedAt = useRef<number | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [promptIndex, setPromptIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const [selectedTodoId, setSelectedTodoId] = useState<number | "new" | null>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mutatingRef = useRef(false);
  const dragSessionRef = useRef<{ projectId: number; initialIds: number[]; order: TodoItem[] } | null>(null);
  const orderSavingRef = useRef(false);
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderStatus, setOrderStatus] = useState("");
  const [pendingAction, setPendingAction] = useState<
    | { kind: "archive" | "delete"; todo: TodoItem }
    | { kind: "delete-project"; project: ProjectItem }
    | null
  >(null);
  const [creatingProject, setCreatingProject] = useState(false);
  const [menuProjectId, setMenuProjectId] = useState<number | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ x: number; y: number } | null>(null);
  const [renamingProjectId, setRenamingProjectId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setPromptIndex((index) => (index + 1) % taskPrompts.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (menuProjectId === null) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuProjectId(null);
        setMenuAnchor(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuProjectId(null);
        setMenuAnchor(null);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuProjectId]);


  const activeProjectRef = useRef<number>(activeProjectId);
  useEffect(() => {
    activeProjectRef.current = activeProjectId;
    if (dragSessionRef.current?.projectId !== activeProjectId) dragSessionRef.current = null;
  }, [activeProjectId]);
  const fetchTodos = useCallback(async (reportError = false) => {
    if (mutatingRef.current || dragSessionRef.current || orderSavingRef.current) return;
    const projectForRequest = activeProjectRef.current;
    const loadingStartedAt = todosLoadingStartedAt.current;
    try {
      const res = await fetch(`/api/todos?projectId=${projectForRequest}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Could not load tasks. Please try again.");
      const data = (await res.json()) as { todos: TodoItem[] };
      if (mutatingRef.current || dragSessionRef.current || orderSavingRef.current) return;
      if (projectForRequest !== activeProjectRef.current || loadingStartedAt !== todosLoadingStartedAt.current) return;
      setTodos(data.todos);
    } catch {
      if (reportError && projectForRequest === activeProjectRef.current && loadingStartedAt === todosLoadingStartedAt.current) {
        setError("Could not load tasks. Please try again.");
      }
    } finally {
      if (loadingStartedAt !== null) {
        const remaining = 1500 - (performance.now() - loadingStartedAt);
        if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      }
      if (projectForRequest === activeProjectRef.current && loadingStartedAt === todosLoadingStartedAt.current) {
        todosLoadingStartedAt.current = null;
        setLoadingTodos(false);
      }
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { projects: ProjectItem[] };
      setProjects(data.projects);
    } catch {
      // ignore
    }
  }, []);

  // Immediate refetch when the project changes or a drawer closes.
  useEffect(() => {
    if (selectedTodoId === null) void fetchTodos(true);
  }, [selectedTodoId, activeProjectId, fetchTodos]);

  // Background sync for the active project.
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && selectedTodoId === null) {
        void fetchTodos();
      }
    }, 2500);

    const onFocus = () => {
      if (selectedTodoId === null) void fetchTodos();
    };

    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [selectedTodoId, fetchTodos]);

  const selectProject = useCallback((projectId: number) => {
    if (projectId === activeProjectRef.current) return;
    activeProjectRef.current = projectId;
    todosLoadingStartedAt.current = performance.now();
    setLoadingTodos(true);
    setError(null);
    setTodos([]);
    setActiveProjectId(projectId);
  }, []);

  const counts = useMemo(() => {
    const completed = todos.filter((t) => t.completed).length;
    return {
      all: todos.length,
      active: todos.length - completed,
      completed,
    };
  }, [todos]);

  const domainOrdinals = useMemo(() => {
    const re = /https?:\/\/[^\s]+/g;
    const sorted = [...todos].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const hostToTodoIds: Record<string, number[]> = {};
    for (const t of sorted) {
      const seen = new Set<string>();
      for (const match of t.title.matchAll(re)) {
        try {
          const host = new URL(match[0]).hostname.replace(/^www\./, "");
          if (seen.has(host)) continue;
          seen.add(host);
          (hostToTodoIds[host] ??= []).push(t.id);
        } catch {
          // ignore malformed URLs
        }
      }
    }
    const perTodo: Record<number, Record<string, number>> = {};
    for (const [host, ids] of Object.entries(hostToTodoIds)) {
      if (ids.length <= 1) continue;
      ids.forEach((id, i) => {
        (perTodo[id] ??= {})[host] = i + 1;
      });
    }
    return perTodo;
  }, [todos]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const [greeting, setGreeting] = useState<string>("");
  useEffect(() => {
    const compute = () => {
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 12) setGreeting("Good morning");
      else if (hour >= 12 && hour < 17) setGreeting("Good afternoon");
      else if (hour >= 17 && hour < 22) setGreeting("Good evening");
      else setGreeting("Good night");
    };
    compute();
    const interval = setInterval(compute, 60_000);
    return () => clearInterval(interval);
  }, []);

  function beginReorder(): boolean {
    if (mutatingRef.current || orderSavingRef.current || dragSessionRef.current) return false;
    dragSessionRef.current = {
      projectId: activeProjectRef.current,
      initialIds: todos.map((todo) => todo.id),
      order: todos,
    };
    setOrderStatus("");
    return true;
  }

  function changeOrder(ids: number[]) {
    const session = dragSessionRef.current;
    if (!session || session.projectId !== activeProjectRef.current) return;
    const byId = new Map(session.order.map((todo) => [todo.id, todo]));
    if (ids.length !== byId.size || ids.some((id) => !byId.has(id))) return;
    const next = ids.map((id) => byId.get(id)!);
    session.order = next;
    setTodos(next);
  }

  async function finishReorder() {
    const session = dragSessionRef.current;
    if (!session) return;
    const todoIds = session.order.map((todo) => todo.id);
    if (todoIds.every((id, index) => id === session.initialIds[index])) {
      dragSessionRef.current = null;
      return;
    }
    orderSavingRef.current = true;
    dragSessionRef.current = null;
    setOrderSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/todos/reorder", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: session.projectId, todoIds }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save task order.");
      setOrderStatus("Task order saved.");
    } catch (error) {
      if (activeProjectRef.current === session.projectId) {
        setError(error instanceof Error ? error.message : "Could not save task order.");
      }
    } finally {
      orderSavingRef.current = false;
      setOrderSaving(false);
      void fetchTodos();
    }
  }

  function moveWithKeyboard(id: number, direction: -1 | 1) {
    const next = moveTodo(todos, id, direction);
    if (next === todos || !beginReorder()) return;
    changeOrder(next.map((todo) => todo.id));
    void finishReorder();
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const title = draftTitle.trim();
    if (!title || submitting) return;

    setSubmitting(true);
    setError(null);
    mutatingRef.current = true;

    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, projectId: activeProjectId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create todo");
      }
      setDraftTitle("");
      setTodos((prev) => [data.todo as TodoItem, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add todo.");
    } finally {
      mutatingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleToggle(todo: TodoItem) {
    const nextCompleted = !todo.completed;
    setError(null);
    mutatingRef.current = true;

    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, completed: nextCompleted } : item
      )
    );

    try {
      const res = await fetch(`/api/todos/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: nextCompleted }),
      });
      if (!res.ok) throw new Error("Failed to update todo.");
      const data = (await res.json()) as { todo: TodoItem };
      setTodos((prev) =>
        prev.map((item) => (item.id === todo.id ? data.todo : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update todo.");
      void fetchTodos();
    } finally {
      mutatingRef.current = false;
    }
  }

  const closeDetails = useCallback(() => {
    setSelectedTodoId(null);
    requestAnimationFrame(() => drawerTriggerRef.current?.focus());
  }, []);

  const handleDetailsSaved = useCallback((todo: TodoItem) => {
    setTodos((previous) => previous.some((item) => item.id === todo.id)
      ? previous.map((item) => item.id === todo.id ? todo : item)
      : [todo, ...previous]);
    if (selectedTodoId === "new") {
      setDraftTitle("");
      closeDetails();
    }
  }, [selectedTodoId, closeDetails]);

  async function handleDelete(id: number) {
    setError(null);
    mutatingRef.current = true;
    setTodos((prev) => prev.filter((item) => item.id !== id));

    try {
      const res = await fetch(`/api/todos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete todo.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete todo.");
      void fetchTodos();
    } finally {
      mutatingRef.current = false;
    }
  }

  async function handleArchive(id: number) {
    setError(null);
    mutatingRef.current = true;
    setTodos((prev) => prev.filter((item) => item.id !== id));

    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: true }),
      });
      if (!res.ok) throw new Error("Failed to archive todo.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive todo.");
      void fetchTodos();
    } finally {
      mutatingRef.current = false;
    }
  }

  async function handleCreateProject(rawName: string) {
    const name = rawName.trim();
    if (!name) return;
    if (projects.length >= MAX_PROJECTS) {
      setError(`You can only have ${MAX_PROJECTS} projects.`);
      setCreatingProject(false);
      return;
    }

    setError(null);
    setCreatingProject(false);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create project.");
      const project = data.project as ProjectItem;
      setProjects((prev) => [...prev, project]);
      selectProject(project.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project.");
    }
  }

  async function handleRenameProject(project: ProjectItem, rawName: string) {
    const name = rawName.trim();
    if (!name || name === project.name) {
      setRenamingProjectId(null);
      return;
    }
    setError(null);
    setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, name } : p)));
    setRenamingProjectId(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to rename project.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename project.");
      void fetchProjects();
    }
  }

  async function handleDeleteProject(project: ProjectItem) {
    setError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete project.");
      const remaining = projects.filter((p) => p.id !== project.id);
      setProjects(remaining);
      if (activeProjectId === project.id) {
        const next = remaining[0];
        if (next) selectProject(next.id);
      }
      void fetchProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project.");
    }
  }

  const headerLabel = greeting || activeProject?.name || "Todos";

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-4 pt-5 pb-4 sm:px-6 sm:pt-8 sm:pb-6">
      <IntroGlow />
      <header className="mb-7 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{headerLabel}</h1>
          <ProgressSummary total={counts.all} done={counts.completed} />
        </div>
        <MobileMenuButton />
      </header>

      <div className="mb-6 -mx-4 flex items-center gap-2 px-4 sm:-mx-6 sm:px-6">
        {/* Mobile: native dropdown picker + options button */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:hidden">
          <div className="relative min-w-0 flex-1">
            <select
              aria-label="Switch project"
              value={activeProjectId ?? ""}
              onChange={(e) => selectProject(Number(e.target.value))}
              className="w-full appearance-none truncate rounded-full border border-outline bg-control py-2.5 pl-4 pr-9 text-sm font-medium text-foreground shadow-sm outline-none transition focus:bg-control-hover"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
            <svg
              aria-hidden
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
          {activeProjectId !== null && (() => {
            const project = projects.find((p) => p.id === activeProjectId);
            if (!project) return null;
            return (
              <button
                type="button"
                aria-label={`Project options for "${project.name}"`}
                title="Project options"
                onClick={(event) => {
                  if (menuProjectId === project.id) {
                    setMenuProjectId(null);
                    setMenuAnchor(null);
                    return;
                  }
                  const rect = event.currentTarget.getBoundingClientRect();
                  setMenuAnchor({ x: rect.left + rect.width / 2, y: rect.bottom });
                  setMenuProjectId(project.id);
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-control hover:text-foreground"
              >
                <MoreHorizontal size={16} aria-hidden="true" />
              </button>
            );
          })()}
        </div>

        <nav aria-label="Projects" className="relative hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto whitespace-nowrap tick-scroll-hidden sm:flex">
          {projects.map((project) => {
            const isActive = project.id === activeProjectId;
            return (
              <div key={project.id} className="relative">
                <div
                  className={`relative inline-flex items-center rounded-full ${isActive ? "text-foreground" : "text-muted"}`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-project-pill"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      className="absolute inset-0 rounded-full bg-control shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      selectProject(project.id);
                    }}
                    className={`relative z-10 inline-flex items-center rounded-full px-4 py-2.5 text-sm transition focus-visible:outline-2 focus-visible:outline-muted ${isActive ? "font-medium" : "hover:text-foreground"}`}
                  >
                    {project.name}
                  </button>
                  {isActive && (
                    <button
                      type="button"
                      aria-label={`Project options for "${project.name}"`}
                      title="Project options"
                      onClick={(event) => {
                        if (menuProjectId === project.id) {
                          setMenuProjectId(null);
                          setMenuAnchor(null);
                          return;
                        }
                        const rect = event.currentTarget.getBoundingClientRect();
                        setMenuAnchor({ x: rect.left + rect.width / 2, y: rect.bottom });
                        setMenuProjectId(project.id);
                      }}
                      className="relative z-10 mr-1.5 flex h-6 w-6 items-center justify-center rounded-full text-muted transition hover:bg-foreground/5 hover:text-foreground"
                    >
                      <MoreHorizontal size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {menuProjectId !== null && menuAnchor && typeof window !== "undefined" && createPortal(
            <AnimatePresence>
              {(() => {
                const project = projects.find((p) => p.id === menuProjectId);
                if (!project) return null;
                return (
                  <div
                    key={`menu-${project.id}`}
                    style={{ position: "fixed", left: menuAnchor.x, top: menuAnchor.y + 6, transform: "translateX(-50%)" }}
                    className="z-50"
                  >
                    <motion.div
                      ref={menuRef}
                      initial={{ opacity: 0, y: reduceMotion ? 0 : -4, scale: reduceMotion ? 1 : 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: reduceMotion ? 0 : -4, scale: reduceMotion ? 1 : 0.96 }}
                      transition={{ duration: reduceMotion ? 0 : 0.14, ease: "easeOut" }}
                      style={{ transformOrigin: "top center" }}
                      className="w-40 overflow-hidden rounded-xl border border-outline bg-control p-1 shadow-panel backdrop-blur-xl"
                      role="menu"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuProjectId(null);
                          setMenuAnchor(null);
                          setRenamingProjectId(project.id);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground transition hover:bg-control-hover"
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Rename
                      </button>
                      {projects.length > 1 && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuProjectId(null);
                            setMenuAnchor(null);
                            setPendingAction({ kind: "delete-project", project });
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 transition hover:bg-red-500/10 dark:text-red-400"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </motion.div>
                  </div>
                );
              })()}
            </AnimatePresence>,
            document.body,
          )}

        </nav>
        {projects.length < MAX_PROJECTS && (
          <button
            type="button"
            aria-label="New project"
            title="New project"
            onClick={() => setCreatingProject(true)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-xs text-muted transition hover:bg-control/50 hover:text-foreground"
          >
            <Plus size={14} aria-hidden="true" />
            <span className="hidden sm:inline">New</span>
          </button>
        )}
      </div>

      {/* Todo List */}
      <section aria-label="Tasks" aria-busy={loadingTodos} className={!loadingTodos && todos.length === 0 ? "flex flex-1 flex-col pb-6" : "flex min-h-0 flex-1 flex-col"}>
        <p id="task-reorder-instructions" className="sr-only">Drag the handle to reorder a task, or focus it and press the Up or Down arrow key.</p>
        <p role="status" className="sr-only">{orderStatus}</p>
        {loadingTodos ? (
          <TaskListSkeleton />
        ) : todos.length === 0 ? (
          <div className="flex min-h-72 flex-1 flex-col items-center justify-center px-4 py-6 text-center sm:min-h-80 sm:py-8">
            <Image
              src="/illustrations/tick-empty-tasks.png"
              width={1448}
              height={1086}
              alt=""
              sizes="(max-width: 640px) 240px, 288px"
              loading="eager"
              className="mb-5 h-auto w-60 select-none sm:w-72"
            />
            <h2 className="text-lg font-medium tracking-tight text-foreground">
              {activeProject ? `No tasks in ${activeProject.name}` : "No tasks yet"}
            </h2>
          </div>
        ) : (
          <Reorder.Group
            axis="y"
            layoutScroll
            values={todos.map((todo) => todo.id)}
            onReorder={changeOrder}
            className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{
              maskImage:
                "linear-gradient(to bottom, black 0, black calc(100% - 56px), transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, black 0, black calc(100% - 56px), transparent 100%)",
            }}
          >
            <AnimatePresence initial={false}>
            {todos.map((todo) => {
              return (
                <DraggableTodoRow
                  key={todo.id}
                  id={todo.id}
                  title={todo.title}
                  busy={orderSaving}
                  onStart={beginReorder}
                  onEnd={() => void finishReorder()}
                  onMove={moveWithKeyboard}
                >
                  <TaskCheckbox
                    completed={todo.completed}
                    ariaLabel={
                      todo.completed
                        ? `Mark "${todo.title}" incomplete`
                        : `Mark "${todo.title}" complete`
                    }
                    onToggle={() => handleToggle(todo)}
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      drawerTriggerRef.current = event.currentTarget as unknown as HTMLButtonElement;
                      setSelectedTodoId(todo.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        drawerTriggerRef.current = event.currentTarget as unknown as HTMLButtonElement;
                        setSelectedTodoId(todo.id);
                      }
                    }}
                    aria-label={`Open details for "${todo.title}"`}
                    title="Open task details"
                    className={`min-w-0 flex-1 cursor-pointer break-words text-left text-sm outline-none transition focus:ring-0 ${todo.completed ? "text-muted line-through" : "text-foreground"}`}
                  >
                    <LinkifiedText text={todo.title} />
                  </div>

                  <div className="flex items-center gap-1">
                    {domainOrdinals[todo.id] &&
                      Object.entries(domainOrdinals[todo.id]).map(([host, n]) => (
                        <span
                          key={host}
                          title={`Occurrence ${n} for ${host}`}
                          aria-label={`Occurrence ${n} for ${host}`}
                          className="mr-1 inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-surface px-2 text-[11px] font-medium leading-none tabular-nums text-muted ring-1 ring-inset ring-outline"
                        >
                          <Link2 size={12} aria-hidden="true" />
                          {n}
                        </span>
                      ))}
                    <button
                      type="button"
                      onClick={() => setPendingAction({ kind: "archive", todo })}
                      aria-label={`Archive "${todo.title}"`}
                      title="Archive"
                      className="rounded-lg p-1.5 text-muted opacity-50 transition hover:bg-control hover:text-foreground group-hover:opacity-100"
                    >
                      <ArchiveIcon size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAction({ kind: "delete", todo })}
                      aria-label={`Delete "${todo.title}"`}
                      title="Delete"
                      className="rounded-lg p-1.5 text-muted opacity-50 transition hover:bg-control hover:text-red-600 group-hover:opacity-100 dark:hover:text-red-400"
                    >
                      <TrashIcon size={15} aria-hidden="true" />
                    </button>
                  </div>
                </DraggableTodoRow>
              );
            })}
            </AnimatePresence>
          </Reorder.Group>
        )}
      </section>

      <div className="sticky bottom-4 z-10 mt-auto pt-2 pb-[env(safe-area-inset-bottom)]">
        {error && (
          <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
        <form onSubmit={handleAdd} className="flex items-center gap-2 rounded-3xl border border-outline bg-control p-2 shadow-panel transition focus-within:border-outline-strong focus-within:ring-2 focus-within:ring-foreground/10">
          <div className="relative min-w-0 flex-1">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder={taskPrompts[promptIndex]}
              aria-label="New todo title"
              maxLength={500}
              className="w-full min-w-0 bg-transparent px-3 py-3 text-sm text-foreground outline-none placeholder:text-transparent"
            />
            {!draftTitle && (
              <AnimatePresence initial={false}>
                <motion.span
                  key={promptIndex}
                  aria-hidden="true"
                  initial={{ opacity: 0, filter: reduceMotion ? "blur(0px)" : "blur(6px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: reduceMotion ? "blur(0px)" : "blur(6px)" }}
                  transition={{ duration: reduceMotion ? 0 : 0.3, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 overflow-hidden text-sm text-ellipsis whitespace-nowrap text-muted"
                >
                  {taskPrompts[promptIndex]}
                </motion.span>
              </AnimatePresence>
            )}
          </div>
          <button
            type="button"
            aria-label="Expand new task"
            aria-haspopup="dialog"
            title="Expand new task"
            disabled={submitting}
            onClick={(event) => {
              drawerTriggerRef.current = event.currentTarget;
              setSelectedTodoId("new");
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-muted transition hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Maximize2Icon size={18} aria-hidden="true" />
          </button>
          <button
            type="submit"
            aria-label={submitting ? "Adding task" : "Add task"}
            title="Add task"
            disabled={!draftTitle.trim() || submitting}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-foreground text-surface transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted disabled:cursor-not-allowed disabled:opacity-30"
          >
            {submitting ? <Spinner size={16} /> : <PlusIcon size={20} aria-hidden="true" />}
          </button>
        </form>
      </div>
      <AnimatePresence>
        {selectedTodoId !== null && (
          <Suspense key={selectedTodoId} fallback={null}>
            <TaskDetailDrawer
              todoId={selectedTodoId === "new" ? null : selectedTodoId}
              initialTitle={selectedTodoId === "new" ? draftTitle : undefined}
              projectId={activeProjectId}
              onClose={closeDetails}
              onSaved={handleDetailsSaved}
            />
          </Suspense>
        )}
      </AnimatePresence>
      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction?.kind === "delete"
            ? "Delete task?"
            : pendingAction?.kind === "archive"
              ? "Archive task?"
              : pendingAction?.kind === "delete-project"
                ? "Delete project?"
                : ""
        }
        message={
          pendingAction?.kind === "delete"
            ? `"${pendingAction.todo.title}" will be permanently removed. This can't be undone.`
            : pendingAction?.kind === "archive"
              ? `"${pendingAction.todo.title}" will be moved out of your lists. You can restore it later from Archived.`
              : pendingAction?.kind === "delete-project"
                ? `"${pendingAction.project.name}" and all its tasks will be permanently removed. This can't be undone.`
                : ""
        }
        confirmLabel={
          pendingAction?.kind === "archive"
            ? "Archive"
            : pendingAction?.kind === "delete-project"
              ? "Delete project"
              : "Delete"
        }
        tone={pendingAction?.kind === "archive" ? "neutral" : "danger"}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return;
          const action = pendingAction;
          setPendingAction(null);
          if (action.kind === "delete") void handleDelete(action.todo.id);
          else if (action.kind === "archive") void handleArchive(action.todo.id);
          else if (action.kind === "delete-project") void handleDeleteProject(action.project);
        }}
      />
      <RenameDialog
        open={renamingProjectId !== null}
        title="Rename project"
        label="Project name"
        maxLength={24}
        initialValue={projects.find((p) => p.id === renamingProjectId)?.name ?? ""}
        onCancel={() => setRenamingProjectId(null)}
        onConfirm={(value) => {
          const project = projects.find((p) => p.id === renamingProjectId);
          if (project) void handleRenameProject(project, value);
        }}
      />
      <RenameDialog
        open={creatingProject}
        title="New project"
        label="Project name"
        maxLength={24}
        initialValue=""
        confirmLabel="Create"
        onCancel={() => setCreatingProject(false)}
        onConfirm={(value) => void handleCreateProject(value)}
      />
    </main>
  );
}

