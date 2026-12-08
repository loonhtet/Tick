# About Tick

**Tick** is a full-stack to-do web application built with **Next.js**, **Neon Postgres**, **Drizzle ORM**, and the **Model Context Protocol (MCP)**. It gives both humans (via the browser UI) and AI agents (via MCP over `stdio` or Streamable HTTP) shared, real-time access to the same task list.

---

## Core Capabilities

- **Web App (`/` and `/archived`)**
  - Quick task creation, completion toggling, filtering (`All`, `Active`, `Done`), and bulk `Clear done`.
  - Rich-text task descriptions powered by **TipTap** (`@tiptap/react` + `@tiptap/starter-kit`) in a task detail drawer (`TaskDetailDrawer`), with server-side ProseMirror schema and nesting validation (`src/lib/task-description.ts`).
  - Archive and restore workflow on `/archived`.
  - Collapsible sidebar navigation, appearance settings (Light, Dark, System themes and 9 optional aura backgrounds), and an in-app **MCP Server** configuration dialog (`Settings -> MCP Server`).
  - Automatic background sync (`GET /api/todos` polling + window focus refetch) so changes made by AI agents appear in the UI without refreshing.

- **MCP Server (`stdio` & Streamable HTTP)**
  - Exposes the same `src/lib/todos.ts` service layer to AI clients such as Antigravity, Claude Code, Claude Desktop, Codex, Cursor, and Windsurf.
  - **Local `stdio` transport** (`src/mcp/stdio.ts` / `npm run mcp`) — works even when the Next.js web server is not running.
  - **Streamable HTTP transport** (`/api/mcp`) — stateless Next.js App Router endpoint supporting optional `Authorization: Bearer <MCP_API_KEY>` protection for hosted deployments.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Cache Components), React 19, TypeScript |
| Styling & Motion | Tailwind CSS v4, `motion`, `lucide-react`, custom animated SVG icons |
| Rich Text | TipTap v3 (`@tiptap/core`, `@tiptap/react`, `@tiptap/starter-kit`) |
| Database | Lakebase Postgres on Neon (`@neondatabase/serverless`) |
| ORM & Migrations | Drizzle ORM (`drizzle-orm/neon-http`) & `drizzle-kit` |
| Validation | Zod v4 |
| MCP | `@modelcontextprotocol/sdk` (`McpServer`, `StdioServerTransport`, `WebStandardStreamableHTTPServerTransport`) |

---

## Database Schema

Defined in `src/db/schema.ts` and managed with migrations in `drizzle/`:

- **`todos` table**
  - `id`: `serial` primary key
  - `title`: `text` (not null, 1–500 chars)
  - `description`: `jsonb` (`@tiptap/react` `JSONContent`, nullable)
  - `completed`: `boolean` (not null, default `false`)
  - `archived`: `boolean` (not null, default `false`)
  - `created_at`: `timestamptz` (not null, default `now()`)
  - `updated_at`: `timestamptz` (not null, default `now()`)

---

## Project Structure

```text
tick/
├── drizzle/                    # SQL migrations & Drizzle snapshots
├── public/illustrations/       # Empty-state illustration assets
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── mcp/route.ts    # Streamable HTTP MCP endpoint
│   │   │   └── todos/          # REST API (/api/todos & /api/todos/[id])
│   │   ├── archived/page.tsx   # Archived tasks view
│   │   ├── layout.tsx          # Root layout & sidebar shell
│   │   └── page.tsx            # Main tasks view
│   ├── components/             # UI components, drawers, settings, animated icons
│   ├── db/
│   │   ├── index.ts            # Lazy Neon HTTP Drizzle client (getDb)
│   │   └── schema.ts           # Drizzle `todos` table definition
│   ├── lib/
│   │   ├── task-description.ts # TipTap/ProseMirror schema, Zod validator, plain-text helpers
│   │   └── todos.ts            # Shared CRUD operations used by API routes & MCP
│   └── mcp/
│       ├── server.ts           # Shared MCP tools & resources registration
│       └── stdio.ts            # Local stdio MCP entrypoint
├── tests/                      # Integration tests
├── drizzle.config.ts           # Drizzle Kit config (uses DATABASE_URL_UNPOOLED)
├── next.config.ts              # Next.js configuration
└── package.json                # Scripts and dependencies
```

---

## HTTP API Endpoints

| Method & Path | Description |
| --- | --- |
| `GET /api/todos` | List tasks (`?filter=all\|active\|completed\|archived`) |
| `POST /api/todos` | Create a task (`{ title, description? }`) |
| `DELETE /api/todos` | Delete all completed tasks |
| `GET /api/todos/[id]` | Fetch a single task including `description` |
| `PATCH /api/todos/[id]` | Update `title`, `completed`, `archived`, or `description` |
| `DELETE /api/todos/[id]` | Permanently delete a task |
| `POST / GET / DELETE /api/mcp` | Stateless Streamable HTTP MCP endpoint |

---

## MCP Tools & Resources

**Tools** (`src/mcp/server.ts`):
- `list_todos` — List tasks (`filter?: "all" | "active" | "completed" | "archived"`)
- `get_todo` — Fetch one task with its plain-text description (`id`)
- `add_todo` — Create a task with an optional plain-text description (`title`, `description?`)
- `update_todo` — Update `title`, `description`, `completed`, and/or `archived` (`id`, ...)
- `toggle_todo` — Set or flip completion (`id`, `completed?`)
- `archive_todo` — Move a task to Archived (`id`)
- `unarchive_todo` — Restore an archived task (`id`)
- `delete_todo` — Permanently delete a task (`id`)
- `clear_completed` — Delete all completed tasks

**Resources**:
- `todos://list` — JSON list of non-archived tasks
- `todos://archived` — JSON list of archived tasks

---

## Environment & Commands

**Environment variables** (see `.env.example`):
- `DATABASE_URL` — Neon pooled Postgres connection string (used at runtime)
- `DATABASE_URL_UNPOOLED` — Neon direct Postgres connection string (used by Drizzle Kit migrations)
- `MCP_API_KEY` — Optional Bearer token to protect `/api/mcp`

**Scripts (`package.json`)**:
- `npm run dev` — Start the Next.js development server (`http://localhost:3000`)
- `npm run build` / `npm start` — Build and run the production Next.js server
- `npm run mcp` — Start the local `stdio` MCP server
- `npm run db:generate` / `npm run db:push` — Generate migrations or push schema changes to Neon
- `npm run lint` — Run ESLint
- `npm test` — Run unit tests (`src/lib/*.test.ts`)
- `npm run test:integration` — Run integration tests against `http://localhost:3000`
