import { boolean, date, index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { JSONContent } from "@tiptap/react";

export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id").primaryKey(),
  dateOfBirth: date("date_of_birth"),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => userProfiles.userId, { onDelete: "cascade" }),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (table) => [index("projects_user_id_idx").on(table.userId)]);

export const todos = pgTable("todos", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => userProfiles.userId, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: jsonb("description").$type<JSONContent>(),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  archived: boolean("archived").notNull().default(false),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  position: integer("position"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (table) => [index("todos_user_id_idx").on(table.userId)]);

export const workspaceSettings = pgTable("workspace_settings", {
  userId: text("user_id").primaryKey().references(() => userProfiles.userId, { onDelete: "cascade" }),
  autoArchiveEnabled: boolean("auto_archive_enabled").notNull().default(true),
  autoArchiveHours: integer("auto_archive_hours").notNull().default(12),
});

export const mcpTokens = pgTable("mcp_tokens", {
  userId: text("user_id").primaryKey().references(() => userProfiles.userId, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
});

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Todo = typeof todos.$inferSelect;
export type NewTodo = typeof todos.$inferInsert;
