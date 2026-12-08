import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteTodo, getTodo, updateTodo } from "@/lib/todos";
import { descriptionSchema } from "@/lib/task-description";

const updateTodoSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").max(500).optional(),
    completed: z.boolean().optional(),
    archived: z.boolean().optional(),
    description: descriptionSchema.optional(),
    projectId: z.number().int().positive().nullable().optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.completed !== undefined ||
      value.archived !== undefined ||
      value.description !== undefined ||
      value.projectId !== undefined,
    { message: "Provide a title, completion state, archive flag, description, or project." }
  );

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const id = parseId((await context.params).id);
  if (!id) return NextResponse.json({ error: "Invalid todo id." }, { status: 400 });
  try {
    const todo = await getTodo(user.id, id);
    if (!todo) return NextResponse.json({ error: "Todo not found." }, { status: 404 });
    return NextResponse.json({ todo }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET todo failed:", error);
    return NextResponse.json({ error: "Failed to load task details." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return NextResponse.json({ error: "Invalid todo id." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateTodoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    const todo = await updateTodo(user.id, id, parsed.data);
    if (!todo) {
      return NextResponse.json({ error: "Todo not found." }, { status: 404 });
    }

    return NextResponse.json({ todo });
  } catch (error) {
    console.error(`PATCH /api/todos/${id} failed:`, error);
    return NextResponse.json(
      { error: "Failed to update todo." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return NextResponse.json({ error: "Invalid todo id." }, { status: 400 });
  }

  try {
    const todo = await deleteTodo(user.id, id);
    if (!todo) {
      return NextResponse.json({ error: "Todo not found." }, { status: 404 });
    }

    return NextResponse.json({ todo });
  } catch (error) {
    console.error(`DELETE /api/todos/${id} failed:`, error);
    return NextResponse.json(
      { error: "Failed to delete todo." },
      { status: 500 }
    );
  }
}
