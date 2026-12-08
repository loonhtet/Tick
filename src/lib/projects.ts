import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { projects, todos, type Project } from "../db/schema";

export const MAX_PROJECTS = 5;
export const DEFAULT_PROJECT_NAME = "Personal";
export class ProjectNotFound extends Error {}

function normalizeName(rawName: string): string {
  const name = rawName.trim();
  if (!name) throw new Error("Project name cannot be empty.");
  if (name.length > 60) throw new Error("Project name must be 60 characters or fewer.");
  return name;
}

export async function listProjects(userId: string): Promise<Project[]> {
  const db = getDb();
  return db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(asc(projects.position), asc(projects.id));
}

export async function ensureDefaultProject(userId: string): Promise<Project> {
  const db = getDb();
  const existing = await db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(asc(projects.position), asc(projects.id))
    .limit(1);
  if (existing[0]) return existing[0];

  // Page prefetches can initialize the same account concurrently.
  const [, , [created]] = await db.batch([
    db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`),
    db.execute(sql`
      INSERT INTO projects (user_id, name, position)
      SELECT ${userId}, ${DEFAULT_PROJECT_NAME}, 0
      WHERE NOT EXISTS (SELECT 1 FROM projects WHERE user_id = ${userId})
    `),
    db.select().from(projects).where(eq(projects.userId, userId))
      .orderBy(asc(projects.position), asc(projects.id)).limit(1),
  ]);

  await db
    .update(todos)
    .set({ projectId: created.id })
    .where(and(eq(todos.userId, userId), sql`${todos.projectId} IS NULL`));

  return created;
}

export async function createProject(userId: string, rawName: string): Promise<Project> {
  const db = getDb();
  const name = normalizeName(rawName);

  const count = await db
    .select({ count: sql<number>`count(*)` })
    .from(projects).where(eq(projects.userId, userId));
  const current = Number(count[0]?.count ?? 0);
  if (current >= MAX_PROJECTS) {
    throw new Error(`You can only have ${MAX_PROJECTS} projects.`);
  }

  const [max] = await db
    .select({ position: projects.position })
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.position))
    .limit(1);
  const nextPosition = (max?.position ?? -1) + 1;

  const [created] = await db
    .insert(projects)
    .values({ userId, name, position: nextPosition })
    .returning();
  return created;
}

export async function renameProject(userId: string, id: number, rawName: string): Promise<Project | null> {
  const db = getDb();
  const name = normalizeName(rawName);
  const [updated] = await db
    .update(projects)
    .set({ name, updatedAt: new Date() })
    .where(and(eq(projects.id, id), eq(projects.userId, userId)))
    .returning();
  return updated ?? null;
}

export async function deleteProject(userId: string, id: number): Promise<Project | null> {
  const db = getDb();
  const [deleted] = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, userId)))
    .returning();
  return deleted ?? null;
}

export async function getProject(userId: string, id: number): Promise<Project | null> {
  const db = getDb();
  const [row] = await db.select().from(projects).where(and(eq(projects.id, id), eq(projects.userId, userId)));
  return row ?? null;
}
