CREATE TABLE IF NOT EXISTS "workspace_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"auto_archive_enabled" boolean DEFAULT true NOT NULL,
	"auto_archive_hours" integer DEFAULT 12 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN IF NOT EXISTS "completed_at" timestamp with time zone;
--> statement-breakpoint
INSERT INTO "workspace_settings" ("id") VALUES (1) ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
-- Older tasks have no completion history; use their last update as the best available timestamp.
UPDATE "todos" SET "completed_at" = "updated_at" WHERE "completed" = true AND "completed_at" IS NULL;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION tick_track_completion() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT NEW.completed THEN
    NEW.completed_at := NULL;
  ELSIF TG_OP = 'INSERT' THEN
    NEW.completed_at := COALESCE(NEW.completed_at, now());
  ELSIF NOT OLD.completed OR (OLD.archived AND NOT NEW.archived) THEN
    NEW.completed_at := now();
  ELSE
    NEW.completed_at := COALESCE(NEW.completed_at, OLD.completed_at, now());
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS tick_track_completion ON todos;
--> statement-breakpoint
CREATE TRIGGER tick_track_completion
BEFORE INSERT OR UPDATE ON todos
FOR EACH ROW EXECUTE FUNCTION tick_track_completion();
