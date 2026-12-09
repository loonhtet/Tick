import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createProject, ensureDefaultProject, listProjects } from "@/lib/projects";

const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(24, "Project name must be 24 characters or fewer"),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    await ensureDefaultProject(user.id);
    const items = await listProjects(user.id);
    return NextResponse.json(
      { projects: items },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/projects failed:", error);
    return NextResponse.json({ error: "Failed to load projects." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid project payload." },
        { status: 400 }
      );
    }
    const project = await createProject(user.id, parsed.data.name);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create project.";
    const status = message.toLowerCase().includes("only have") ? 400 : 500;
    if (status === 500) console.error("POST /api/projects failed:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
