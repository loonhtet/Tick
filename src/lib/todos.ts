import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { todos, type Todo } from "../db/schema";
import { descriptionSchema } from "./task-description";
import type { JSONContent } from "@tiptap/react";
import { todoOrderSchema } from "./todo-order";
import { archiveDueTodos } from "./auto-archive";
import { getProject, ProjectNotFound } from "./projects";

export type TodoFilter = "all" | "active" | "completed" | "archived";

export interface ListTodosOptions {
  filter?: TodoFilter;
  projectId?: number | null;
}

function normalizeTitle(rawTitle: string): string {
  const title = rawTitle.trim();
  if (!title) {
    throw new Error("Todo title cannot be empty.");
  }
  if (title.length > 500) {
    throw new Error("Todo title must be 500 characters or fewer.");
  }
  return title;
}

export async function listTodos(
  userId: string,
  filterOrOptions: TodoFilter | ListTodosOptions = "all"
): Promise<Omit<Todo, "description">[]> {
  const options: ListTodosOptions =
    typeof filterOrOptions === "string" ? { filter: filterOrOptions } : filterOrOptions;
  const filter = options.filter ?? "all";

  await archiveDueTodos(userId);

  const db = getDb();
  const baseQuery = db.select({
    id: todos.id,
    userId: todos.userId,
    title: todos.title,
    completed: todos.completed,
    completedAt: todos.completedAt,
    archived: todos.archived,
    projectId: todos.projectId,
    position: todos.position,
    createdAt: todos.createdAt,
    updatedAt: todos.updatedAt,
  }).from(todos);

  const conditions = [eq(todos.userId, userId)];

  if (filter === "archived") {
    conditions.push(eq(todos.archived, true));
  } else {
    conditions.push(eq(todos.archived, false));
    if (filter === "active") conditions.push(eq(todos.completed, false));
    if (filter === "completed") conditions.push(eq(todos.completed, true));
  }

  if (options.projectId !== undefined && options.projectId !== null) {
    conditions.push(eq(todos.projectId, options.projectId));
  }

  const whereClause = conditions.length === 1 ? conditions[0] : and(...conditions);

  if (filter === "archived") {
    return baseQuery.where(whereClause).orderBy(desc(todos.updatedAt), desc(todos.id));
  }

  if (filter === "active") {
    return baseQuery.where(whereClause).orderBy(sql`${todos.position} ASC NULLS FIRST`, desc(todos.createdAt), desc(todos.id));
  }

  if (filter === "completed") {
    return baseQuery.where(whereClause).orderBy(sql`${todos.position} ASC NULLS FIRST`, desc(todos.updatedAt), desc(todos.id));
  }

  return baseQuery.where(whereClause).orderBy(sql`${todos.position} ASC NULLS FIRST`, desc(todos.createdAt), desc(todos.id));
}

export class TodoOrderConflict extends Error {}

export async function reorderTodos(userId: string, projectId: number, todoIds: number[]): Promise<void> {
  todoOrderSchema.parse({ projectId, todoIds });
  const requested = sql.join(todoIds.map((id, position) => sql`(${id}::integer, ${position}::integer)`), sql`, `);
  // Validate the complete project membership and write every position in one statement.
  const result = await getDb().execute<{ id: number }>(sql`
    WITH current_tasks AS MATERIALIZED (
      SELECT id FROM todos
      WHERE project_id = ${projectId} AND user_id = ${userId} AND archived = false
      FOR UPDATE
    ), requested(id, position) AS (VALUES ${requested})
    UPDATE todos SET position = requested.position
    FROM requested
    WHERE todos.id = requested.id
      AND todos.user_id = ${userId}
      AND NOT EXISTS (SELECT id FROM current_tasks EXCEPT SELECT id FROM requested)
      AND NOT EXISTS (SELECT id FROM requested EXCEPT SELECT id FROM current_tasks)
    RETURNING todos.id
  `);
  if (result.rows.length !== todoIds.length) {
    throw new TodoOrderConflict("The task list changed. Refresh and try reordering again.");
  }
}

export async function createTodo(
  userId: string,
  rawTitle: string,
  description?: JSONContent,
  projectId?: number | null
): Promise<Todo> {
  const db = getDb();
  const title = normalizeTitle(rawTitle);
  if (projectId != null && !(await getProject(userId, projectId))) throw new ProjectNotFound("Project not found.");
  const parsedDescription = description === undefined ? undefined : descriptionSchema.parse(description);
  const [created] = await db
    .insert(todos)
    .values({ userId, title, description: parsedDescription, projectId: projectId ?? null })
    .returning();
  return created;
}

export async function updateTodo(
  userId: string,
  id: number,
  patch: { title?: string; completed?: boolean; archived?: boolean; description?: JSONContent; projectId?: number | null }
): Promise<Todo | null> {
  const db = getDb();
  const updates: Partial<{
    title: string;
    completed: boolean;
    archived: boolean;
    description: JSONContent;
    projectId: number | null;
    updatedAt: Date;
  }> = {
    updatedAt: new Date(),
  };

  if (patch.title !== undefined) {
    updates.title = normalizeTitle(patch.title);
  }

  if (patch.completed !== undefined) {
    updates.completed = patch.completed;
  }

  if (patch.archived !== undefined) {
    updates.archived = patch.archived;
  }

  if (patch.description !== undefined) {
    updates.description = descriptionSchema.parse(patch.description);
  }

  if (patch.projectId !== undefined) {
    if (patch.projectId !== null && !(await getProject(userId, patch.projectId))) return null;
    updates.projectId = patch.projectId;
  }

  if (
    patch.title === undefined &&
    patch.completed === undefined &&
    patch.archived === undefined &&
    patch.description === undefined &&
    patch.projectId === undefined
  ) {
    const [existing] = await db.select().from(todos).where(and(eq(todos.id, id), eq(todos.userId, userId)));
    return existing ?? null;
  }

  const [updated] = await db
    .update(todos)
    .set(updates)
    .where(and(eq(todos.id, id), eq(todos.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function getTodo(userId: string, id: number): Promise<Todo | null> {
  const [todo] = await getDb().select().from(todos).where(and(eq(todos.id, id), eq(todos.userId, userId)));
  return todo ?? null;
}

export async function toggleTodo(
  userId: string,
  id: number,
  completed?: boolean
): Promise<Todo | null> {
  const db = getDb();
  const [existing] = await db.select().from(todos).where(and(eq(todos.id, id), eq(todos.userId, userId)));
  if (!existing) return null;

  const nextCompleted =
    typeof completed === "boolean" ? completed : !existing.completed;

  const [updated] = await db
    .update(todos)
    .set({ completed: nextCompleted, updatedAt: new Date() })
    .where(and(eq(todos.id, id), eq(todos.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function deleteTodo(userId: string, id: number): Promise<Todo | null> {
  const db = getDb();
  const [deleted] = await db
    .delete(todos)
    .where(and(eq(todos.id, id), eq(todos.userId, userId)))
    .returning();
  return deleted ?? null;
}

export async function clearCompletedTodos(userId: string): Promise<Todo[]> {
  const db = getDb();
  return db.delete(todos).where(and(eq(todos.completed, true), eq(todos.userId, userId))).returning();
}
