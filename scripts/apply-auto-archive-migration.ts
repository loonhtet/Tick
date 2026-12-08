import { config } from "dotenv";
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

async function main() {
  const databaseUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL_UNPOOLED or DATABASE_URL is required.");
  const query = neon(databaseUrl);
  const migration = await readFile(new URL("../drizzle/0003_massive_old_lace.sql", import.meta.url), "utf8");
  const [ownership] = await query`SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='workspace_settings' AND column_name='user_id') AS enabled`;
  const statements = migration.split("--> statement-breakpoint").map((statement) => statement.trim()).filter(Boolean)
    .filter((statement) => !ownership.enabled || /^(CREATE OR REPLACE FUNCTION|DROP TRIGGER|CREATE TRIGGER)/.test(statement));
  await query.transaction([query.query("SET LOCAL search_path TO public"), ...statements.map((statement) => query.query(statement))]);
  console.log("Auto-archive migration applied. Existing settings and completion timers were preserved.");
}

main().catch((error) => {
  console.error("Auto-archive migration failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
