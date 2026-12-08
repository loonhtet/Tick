import { eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { workspaceSettings } from "../db/schema";
import { autoArchiveSettingsUpdateSchema, type AutoArchiveSettings } from "./auto-archive-settings";

export async function getAutoArchiveSettings(userId: string): Promise<AutoArchiveSettings> {
  const [settings] = await getDb().select().from(workspaceSettings).where(eq(workspaceSettings.userId, userId));
  return {
    enabled: settings?.autoArchiveEnabled ?? true,
    hours: settings?.autoArchiveHours ?? 12,
  };
}

export async function saveAutoArchiveSettings(userId: string, input: AutoArchiveSettings): Promise<AutoArchiveSettings> {
  const settings = autoArchiveSettingsUpdateSchema.parse(input);
  const values = { autoArchiveEnabled: settings.enabled, autoArchiveHours: settings.hours };
  await getDb().insert(workspaceSettings).values({ userId, ...values })
    .onConflictDoUpdate({ target: workspaceSettings.userId, set: values });
  return settings;
}

export const archiveDueTodosQuery = (userId: string) => sql`
  UPDATE todos SET archived = true, updated_at = now()
  FROM workspace_settings AS settings
  WHERE settings.user_id = ${userId} AND todos.user_id = settings.user_id AND settings.auto_archive_enabled
    AND todos.completed AND NOT todos.archived
    AND todos.completed_at <= now() - settings.auto_archive_hours * interval '1 hour'
  RETURNING todos.id
`;

export async function archiveDueTodos(userId: string): Promise<number> {
  const result = await getDb().execute(archiveDueTodosQuery(userId));
  return result.rows.length;
}
