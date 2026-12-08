import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { mcpTokens } from "../db/schema";

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createMcpToken(userId: string) {
  const token = `tick_${randomBytes(32).toString("base64url")}`;
  await getDb().insert(mcpTokens).values({ userId, tokenHash: tokenHash(token) })
    .onConflictDoUpdate({ target: mcpTokens.userId, set: { tokenHash: tokenHash(token) } });
  return token;
}

export async function getMcpUserId(token: string | undefined): Promise<string | null> {
  if (!token || !/^tick_[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [row] = await getDb().select({ userId: mcpTokens.userId }).from(mcpTokens).where(eq(mcpTokens.tokenHash, tokenHash(token)));
  return row?.userId ?? null;
}
