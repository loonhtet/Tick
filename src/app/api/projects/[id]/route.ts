import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteProject, renameProject } from "@/lib/projects";

const patchProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name cannot be empty").max(24, "Project name must be 24 characters or fewer"),
});

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "Invalid project id." }, { status: 400 });

  try {
    const body = await request.json();
    const parsed = patchProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid project payload." },
        { status: 400 }
      );
    }
    const project = await renameProject(user.id, id, parsed.data.name);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json({ project });
  } catch (error) {
    console.error(`PATCH /api/projects/${id} failed:`, error);
    return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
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
  if (!id) return NextResponse.json({ error: "Invalid project id." }, { status: 400 });

  try {
    const project = await deleteProject(user.id, id);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json({ project });
  } catch (error) {
    console.error(`DELETE /api/projects/${id} failed:`, error);
    return NextResponse.json({ error: "Failed to delete project." }, { status: 500 });
  }
}
