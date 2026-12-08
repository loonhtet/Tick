import { Suspense } from "react";
import { TickApp, type ProjectItem, type TodoItem } from "@/components/TickApp";
import { TaskListSkeleton } from "@/components/TaskListSkeleton";
import { listTodos } from "@/lib/todos";
import { ensureDefaultProject, listProjects } from "@/lib/projects";
import { requirePageUser } from "@/lib/auth/server";

async function TickLoader() {
  const user = await requirePageUser();
  const defaultProject = await ensureDefaultProject(user.id);
  const [projectRows, todoRows] = await Promise.all([
    listProjects(user.id),
    listTodos(user.id, { filter: "all", projectId: defaultProject.id }),
  ]);
  const initialProjects: ProjectItem[] = projectRows.map((row) => ({
    id: row.id,
    name: row.name,
    position: row.position,
  }));
  const initialTodos: TodoItem[] = todoRows.map((row) => ({
    id: row.id,
    title: row.title,
    completed: row.completed,
    projectId: row.projectId ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  return (
    <TickApp
      initialProjects={initialProjects}
      initialProjectId={defaultProject.id}
      initialTodos={initialTodos}
    />
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-16">
          <div className="mb-8 flex items-center justify-between">
            <div className="h-9 w-28 animate-pulse rounded-xl bg-control" />
            <div className="h-7 w-36 animate-pulse rounded-full bg-control" />
          </div>
          <div className="mb-5 h-11 w-full animate-pulse rounded-xl bg-control" />
          <TaskListSkeleton />
        </main>
      }
    >
      <TickLoader />
    </Suspense>
  );
}
