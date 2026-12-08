import { config } from "dotenv";
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("A database connection is required.");
  const query = neon(url);
  const [status] = await query`SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='todos' AND column_name='user_id') AS applied`;
  if (status.applied) {
    console.log("Auth migration already applied; account data was preserved.");
    return;
  }
  const migration = await readFile(new URL("../drizzle/0004_free_spirit.sql", import.meta.url), "utf8");
  const statements = migration.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
  await query.transaction(statements.map((statement) => query.query(statement)));
  console.log("Private-workspace migration applied. Legacy unowned tasks, projects, and settings were cleared.");
}

main().catch((error) => {
  console.error("Auth migration failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
