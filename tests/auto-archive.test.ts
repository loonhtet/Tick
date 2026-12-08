import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { PgDialect } from "drizzle-orm/pg-core";
import { archiveDueTodosQuery } from "../src/lib/auto-archive";

const databaseUrl = process.env.AUTO_ARCHIVE_TEST_DATABASE_URL;

export async function autoArchiveRegressionStatements(): Promise<string[]> {
  const schema = `auto_archive_test_${randomUUID().replaceAll("-", "")}`;
  const migration = await readFile(new URL("../drizzle/0003_massive_old_lace.sql", import.meta.url), "utf8");
  const ownershipMigration = (await readFile(new URL("../drizzle/0004_free_spirit.sql", import.meta.url), "utf8")).replaceAll('"public".', `"${schema}".`);
  const archive = new PgDialect().sqlToQuery(archiveDueTodosQuery("test-owner").inlineParams()).sql;
  return [
    `CREATE SCHEMA "${schema}"`,
    `SET LOCAL search_path TO "${schema}"`,
    `CREATE TABLE projects (id integer PRIMARY KEY)`,
    `CREATE TABLE todos (id integer PRIMARY KEY, title text NOT NULL, description jsonb, completed boolean NOT NULL DEFAULT false, archived boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now())`,
    `INSERT INTO todos (id, title, description, completed, updated_at) VALUES (1, 'Old completed', '{"keep":true}', true, now() - interval '13 hours')`,
    ...migration.split("--> statement-breakpoint").map((statement) => statement.trim()).filter(Boolean),
    ...migration.split("--> statement-breakpoint").map((statement) => statement.trim()).filter(Boolean),
    ...ownershipMigration.split("--> statement-breakpoint").map((statement) => statement.trim()).filter(Boolean),
    `DO $$ BEGIN IF EXISTS(SELECT 1 FROM todos) THEN RAISE EXCEPTION 'Legacy workspace was not cleared'; END IF; END $$`,
    `INSERT INTO user_profiles (user_id) VALUES ('test-owner'), ('other-owner')`,
    `INSERT INTO workspace_settings (user_id) VALUES ('test-owner'), ('other-owner')`,
    `INSERT INTO todos (id, user_id, title, description, completed, completed_at) VALUES (1, 'test-owner', 'Old completed', '{"keep":true}', true, now() - interval '13 hours')`,
    `INSERT INTO todos (id, user_id, title, completed, completed_at) VALUES (2, 'test-owner', 'Just completed', true, now()), (3, 'test-owner', 'Incomplete', false, NULL), (4, 'test-owner', 'Boundary', true, now() - interval '12 hours'), (5, 'test-owner', 'Before boundary', true, now() - interval '12 hours' + interval '1 second'), (6, 'other-owner', 'Private', true, now() - interval '24 hours')`,
    archive,
    `DO $$ BEGIN
      IF (SELECT array_agg(id ORDER BY id) FROM todos WHERE archived) IS DISTINCT FROM ARRAY[1,4] THEN RAISE EXCEPTION 'Incorrect archive cutoff'; END IF;
      IF NOT (SELECT completed AND title = 'Old completed' AND description = '{"keep":true}'::jsonb FROM todos WHERE id=1) THEN RAISE EXCEPTION 'Content changed'; END IF;
      IF (SELECT archived FROM todos WHERE id=6) THEN RAISE EXCEPTION 'Archived another account task'; END IF;
    END $$`,
    `UPDATE workspace_settings SET auto_archive_enabled = false WHERE user_id='test-owner'`,
    `UPDATE todos SET completed_at = now() - interval '20 hours' WHERE id=2`,
    archive,
    `DO $$ BEGIN IF (SELECT archived FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Disabled setting ignored'; END IF; END $$`,
    `UPDATE workspace_settings SET auto_archive_enabled = true, auto_archive_hours = 24 WHERE user_id='test-owner'`,
    archive,
    `DO $$ BEGIN IF (SELECT archived FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Custom delay ignored'; END IF; END $$`,
    `UPDATE workspace_settings SET auto_archive_hours = 12 WHERE user_id='test-owner'`,
    `UPDATE todos SET title = 'Edited completed', completed = true WHERE id=2`,
    archive,
    `DO $$ BEGIN IF NOT (SELECT archived FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Edit or repeated completion reset timer'; END IF; END $$`,
    `UPDATE todos SET archived = false WHERE id=2`,
    archive,
    `DO $$ BEGIN IF (SELECT archived OR completed_at <> now() FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Restore did not restart timer'; END IF; END $$`,
    `UPDATE todos SET completed = false WHERE id=2`,
    `DO $$ BEGIN IF (SELECT completed_at IS NOT NULL FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Unchecking did not cancel timer'; END IF; END $$`,
    `UPDATE todos SET completed = true WHERE id=2`,
    `DO $$ BEGIN IF (SELECT completed_at IS DISTINCT FROM now() FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Rechecking did not restart timer'; END IF; END $$`,
    archive,
    `DO $$ BEGIN IF (SELECT archived FROM todos WHERE id=2) THEN RAISE EXCEPTION 'Recently completed archived'; END IF; END $$`,
    // Force rollback after all assertions; no test schema, tasks, or settings are retained.
    `DO $$ BEGIN RAISE EXCEPTION 'AUTO_ARCHIVE_TEST_ROLLBACK_OK'; END $$`,
  ];
}

test("auto-archive migration, cutoff, settings, completion lifecycle, and data preservation", { skip: !databaseUrl }, async () => {
  const query = neon(databaseUrl!);
  const statements = await autoArchiveRegressionStatements();
  await assert.rejects(query.transaction(statements.map((statement) => query.query(statement))), /AUTO_ARCHIVE_TEST_ROLLBACK_OK/);
});
