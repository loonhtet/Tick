import { Suspense } from "react";
import { ArchivedList, type ArchivedTodo } from "@/components/ArchivedList";
import { TaskListSkeleton } from "@/components/TaskListSkeleton";
import { listTodos } from "@/lib/todos";
import { requirePageUser } from "@/lib/auth/server";

async function ArchivedLoader() {
  const user = await requirePageUser();
  const rows = await listTodos(user.id, "archived");
  const initial: ArchivedTodo[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    completed: row.completed,
    updatedAt: row.updatedAt.toISOString(),
  }));

  return <ArchivedList initialTodos={initial} />;
}

export default function ArchivedPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-16">
          <div className="mb-8 h-9 w-40 animate-pulse rounded-xl bg-control" />
          <TaskListSkeleton />
        </main>
      }
    >
      <ArchivedLoader />
    </Suspense>
  );
}
