import { getDb } from "../db";
import { userProfiles, workspaceSettings } from "../db/schema";

export async function ensureUserProfile(userId: string, dateOfBirth?: string) {
  const db = getDb();
  await db.batch([
    db.insert(userProfiles).values({ userId, dateOfBirth }).onConflictDoNothing(),
    db.insert(workspaceSettings).values({ userId }).onConflictDoNothing(),
  ]);
}
