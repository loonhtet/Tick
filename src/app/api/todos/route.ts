import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { descriptionSchema } from "@/lib/task-description";
import { ProjectNotFound } from "@/lib/projects";
import {
  clearCompletedTodos,
  createTodo,
  listTodos,
  type TodoFilter,
} from "@/lib/todos";

const createTodoSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(500),
  description: descriptionSchema.optional(),
  projectId: z.number().int().positive().optional(),
});

function parseFilter(value: string | null): TodoFilter {
  if (value === "active" || value === "completed" || value === "archived") return value;
  return "all";
}

function parseProjectId(value: string | null): number | undefined {
  if (!value) return undefined;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return undefined;
  return id;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    const filter = parseFilter(request.nextUrl.searchParams.get("filter"));
    const projectId = parseProjectId(request.nextUrl.searchParams.get("projectId"));
    const items = await listTodos(user.id, { filter, projectId: projectId ?? null });
    return NextResponse.json(
      { todos: items },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/todos failed:", error);
    return NextResponse.json(
      { error: "Failed to load todos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    const body = await request.json();
    const parsed = createTodoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid todo payload." },
        { status: 400 }
      );
    }

    const todo = await createTodo(
      user.id,
      parsed.data.title,
      parsed.data.description,
      parsed.data.projectId ?? null
    );
    return NextResponse.json({ todo }, { status: 201 });
  } catch (error) {
    if (error instanceof ProjectNotFound) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    console.error("POST /api/todos failed:", error);
    return NextResponse.json(
      { error: "Failed to create todo." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    const deleted = await clearCompletedTodos(user.id);
    return NextResponse.json({ deletedCount: deleted.length, deleted });
  } catch (error) {
    console.error("DELETE /api/todos failed:", error);
    return NextResponse.json(
      { error: "Failed to clear completed todos." },
      { status: 500 }
    );
  }
}
