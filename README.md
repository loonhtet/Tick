# Tick

A simple Next.js to-do web app backed by **Neon Postgres**, with a built-in **MCP server** (both `stdio` and Streamable HTTP) so AI agents like Antigravity, Claude, and Codex can manage your tasks.

## Stack

- **Web App:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Database:** Lakebase Postgres on Neon + Drizzle ORM (`@neondatabase/serverless`)
- **MCP:** `@modelcontextprotocol/sdk` (`stdio` + `/api/mcp` Streamable HTTP)

## Quick Start

1. Copy `.env.example` to `.env.local` and fill in your Neon database URLs, the branch's `NEON_AUTH_BASE_URL`, and a private `NEON_AUTH_COOKIE_SECRET` (generate with `openssl rand -base64 32`). Enable Managed Neon Auth with email/password on the same branch. Register your production origin as a trusted domain before deploying.
2. On a new, empty database, push the schema and install completion tracking:
   ```bash
   npm run db:push
   npm run db:auto-archive
   ```
3. Start the web app:
   ```bash
   npm run dev
   ```
   Open [https://localhost:3000](https://localhost:3000). The development server uses Next.js's local HTTPS support so Safari can persist the auth SDK's Secure session cookies. On first launch, macOS may ask you to approve the local development certificate setup. Keep the certificate keys private; `certificates/` is ignored by Git.

## Authentication and private workspaces

Use `/signup` to create an account with a name, date of birth, email, and password, then open `/app/todo`. `/login` restores an existing session; **Log out** is in the sidebar. Passwords and sessions are managed by Neon Auth. Date of birth is stored in the account's private application profile.

Projects, tasks, archived tasks, and auto-archive settings belong to the signed-in account. Pages require a session, APIs reject signed-out requests with 401, and task/project access is checked against the account on every read or mutation. The five-project limit applies per account.

For the legacy single-workspace database, `npm run db:auth` applies migration `0004_free_spirit.sql`. **This clean-start migration permanently removes the old unowned tasks, projects, and settings**, as requested for this installation. Its runner preserves account data when rerun. Do not use it to migrate legacy data you need to retain, or run older builds without ownership checks after introducing private accounts.

This setup uses the branch's default email/password flow without mandatory email verification. Email verification and password-recovery pages are outside the supplied auth pages; configure those flows and production email delivery before enabling them.

## Task details

Reorder tasks with the drag handle that appears when hovering a row. Keyboard users can focus the handle and press Up or Down. Task order is saved per project; new tasks appear at the top. Apply the additive task-position schema with `npm run db:push`; existing tasks retain their order, and rolling back the app can leave the nullable position column in place.

Click a task to open its bottom drawer. Edit the title and description, format text with the bottom-left toolbar, then choose **Save changes**. Escape or a click outside closes the drawer; unsaved edits require confirmation before discarding.

Use the expand icon beside the composer’s plus button to create a task with details. It carries over the typed title and creates the task only when you choose **Create task**.

Descriptions use Tiptap JSON in an optional `todos.description` column. Apply the additive schema change with `npm run db:push`. Existing tasks start with an empty description. To roll back the app, retain this column so saved descriptions are preserved.

Run `npm test` for validation and ordering tests. `npm run test:integration` targets an **isolated test-branch app at https://localhost:3001**, creates synthetic accounts there, and verifies the auth forms, sessions, sign-out, cross-account denial, MCP token isolation, task details, and task ordering. It requires HTTPS and refuses another host or port, so a permissive HTTP test cookie jar cannot hide Safari's Secure-cookie restrictions. Set a separate `TICK_BUILD_DIR` (for example `.next/auth-test`) when running that server alongside the normal app. Delete the disposable Neon test branch after testing; do not point these tests at the main database.

## Auto-archive

**Settings → Tasks** controls automatic archiving for the account's projects. It defaults to enabled with a 12-hour delay; choose 6, 12, or 24 hours, or turn it off. **Revert to default** selects On and 12 hours; **Save changes** applies the settings. Changes are saved in the database and apply to both the web app and MCP.

Apply `npm run db:auto-archive` before starting this version. The additive, repeatable migration installs completion tracking for all task writers and preserves existing data. Existing completed tasks use their last-updated time because their original completion time was not recorded. Editing a task does not reset its timer; marking it incomplete cancels it, and restoring a completed task starts a new timer.

Due tasks are archived on the next task-list read, including the app's existing 2.5-second background refresh and MCP list requests. No background process is required; if all clients are closed, archiving is processed when a client next reads a list. Archived tasks retain their content and can be restored. Disabling auto-archive does not restore tasks already archived; shortening the delay can archive existing completed tasks on the next refresh.

To roll back this feature, disable it in Settings before reverting the app. Leave the additive table, column, and completion trigger in place to preserve settings and timestamps.

## MCP Tools & Resources

**Tools:**
- `list_todos` (`filter?: "all" | "active" | "completed"`)
- `add_todo` (`title`)
- `toggle_todo` (`id`, `completed?`)
- `update_todo` (`id`, `title`)
- `delete_todo` (`id`)
- `clear_completed`

**Resource:**
- `todos://list`

### Connect via stdio (Antigravity, Claude Desktop, Claude Code, Codex)

```json
{
  "mcpServers": {
    "tick": {
      "command": "npx",
      "args": ["tsx", "/Users/codigo/Personal/todo/tick/src/mcp/stdio.ts"],
      "env": { "TICK_MCP_TOKEN": "<YOUR_PERSONAL_TOKEN>" }
    }
  }
}
```

### Connect via Streamable HTTP (local or deployed)

Point your MCP client at `http://localhost:3000/api/mcp` (or `https://<your-domain>/api/mcp`).
Create a personal token in **Settings → MCP Server** and send `Authorization: Bearer <YOUR_PERSONAL_TOKEN>`. Each token accesses only its owner's workspace. Creating another token replaces the previous one; copy it during that visit. Tokens are stored as hashes. Local stdio clients pass the same token in `TICK_MCP_TOKEN` and need the local database configuration. The old shared `MCP_API_KEY` is no longer used.
