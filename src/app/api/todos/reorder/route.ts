import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { NextRequest, NextResponse } from "next/server";
import { todoOrderSchema } from "@/lib/todo-order";
import { reorderTodos, TodoOrderConflict } from "@/lib/todos";

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  const parsed = todoOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid task order." }, { status: 400 });
  }
  try {
    await reorderTodos(user.id, parsed.data.projectId, parsed.data.todoIds);
    return NextResponse.json({ saved: true });
  } catch (error) {
    if (error instanceof TodoOrderConflict) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("PATCH /api/todos/reorder failed:", error);
    return NextResponse.json({ error: "Could not save task order." }, { status: 500 });
  }
}
