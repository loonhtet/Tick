"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Disclosure } from "../Disclosure";

type ClientId = "claude-code" | "claude-desktop" | "codex" | "cursor" | "windsurf" | "generic";

const CLIENTS: { id: ClientId; label: string; transports: ("http" | "stdio")[]; hint: string; logo?: React.ReactNode }[] = [
  { id: "claude-code", label: "Claude Code", transports: ["stdio", "http"], hint: "Add to ~/.claude.json under mcpServers, or run claude mcp add.", logo: <ClaudeLogo /> },
  { id: "claude-desktop", label: "Claude Desktop", transports: ["stdio"], hint: "Edit ~/Library/Application Support/Claude/claude_desktop_config.json (macOS) or the equivalent on your OS.", logo: <ClaudeLogo /> },
  { id: "codex", label: "Codex", transports: ["http", "stdio"], hint: "Add under mcpServers in your Codex settings.", logo: <OpenAiLogo /> },
  { id: "cursor", label: "Cursor", transports: ["http", "stdio"], hint: "Settings → MCP → Add new server, then paste the JSON.", logo: <CursorLogo /> },
  { id: "windsurf", label: "Windsurf", transports: ["http", "stdio"], hint: "Settings → Model Context Protocol → Add server.", logo: <WindsurfLogo /> },
  { id: "generic", label: "Other MCP client", transports: ["http", "stdio"], hint: "Any client that speaks the MCP mcpServers config format." },
];

function ClaudeLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
      <path d="M17.3041 3.541h-3.6718l6.696 16.918H24zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409zm-.3712 10.2232 2.2766-5.9247 2.2766 5.9247Z"/>
    </svg>
  );
}

function OpenAiLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
      <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.8956zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.4069-.6813zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/>
    </svg>
  );
}

function CursorLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
      <path d="M11.925.015L.015 6.76l11.91 6.747 11.91-6.747zm-.009 6.75L.009 10.258V17.247l11.907 6.738zm.009 0v17.22L23.985 17.247V10.258z"/>
    </svg>
  );
}

function WindsurfLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
      <path d="M3.5 18.2c2.3-5.4 7.1-9.6 12.9-11.3l4.1-1.2-1.8 3.9c-2.5 5.4-7.4 9.4-13.1 10.7L1.9 21zm2.9-1.4 1.7-.4c4-.9 7.4-3.4 9.6-6.9l.6-1-1.1.3c-4 1.1-7.4 3.6-9.6 7z"/>
    </svg>
  );
}

const TOOL_SUMMARY = [
  { name: "list_todos", description: "List tasks. Filter by state (all, active, completed, archived) and/or project id." },
  { name: "get_todo", description: "Fetch one task with its full description." },
  { name: "add_todo", description: "Create a new task, optionally with a description and project id." },
  { name: "update_todo", description: "Update title, description, completion, archive flag, or project id." },
  { name: "toggle_todo", description: "Mark a task complete or incomplete." },
  { name: "archive_todo", description: "Move a task to the Archived list." },
  { name: "unarchive_todo", description: "Restore an archived task." },
  { name: "delete_todo", description: "Delete a task permanently." },
  { name: "clear_completed", description: "Delete all completed tasks at once." },
  { name: "list_projects", description: "List all projects (up to 5)." },
  { name: "create_project", description: "Create a new project (max 5)." },
  { name: "rename_project", description: "Rename an existing project." },
  { name: "delete_project", description: "Delete a project and all of its tasks." },
];

export function McpSettings({ projectRoot }: { projectRoot: string }) {
  const [client, setClient] = useState<ClientId>("claude-code");
  const [transport, setTransport] = useState<"http" | "stdio">("stdio");
  const active = CLIENTS.find((item) => item.id === client) ?? CLIENTS[0];
  const available = active.transports;
  const resolvedTransport = available.includes(transport) ? transport : available[0];

  return (
    <section aria-labelledby="mcp-title" className="space-y-10">
      <header>
        <h3 id="mcp-title" className="text-lg font-semibold tracking-tight">MCP Server</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Let Claude, Codex, Cursor, or any MCP client read and change tasks here. Pick a client, copy the config, paste it in.
        </p>
      </header>

      <Field step="1" label="Pick your client">
        <div className="flex flex-wrap gap-2">
          {CLIENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={client === item.id}
              onClick={() => setClient(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted ${client === item.id ? "border-foreground bg-foreground text-surface" : "border-outline bg-control text-muted hover:text-foreground"}`}
            >
              {item.logo}
              {item.label}
            </button>
          ))}
        </div>
      </Field>

      <Field step="2" label="Choose a transport">
        <div role="tablist" className="inline-flex rounded-xl border border-outline bg-control p-1">
          {available.map((value) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={resolvedTransport === value}
              onClick={() => setTransport(value)}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition ${resolvedTransport === value ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}
            >
              {value === "stdio" ? "Local stdio" : "Streamable HTTP"}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          {resolvedTransport === "stdio"
            ? "Local stdio runs inside your client — a single developer machine, no network round trip."
            : "Streamable HTTP uses the running Next.js server — good for remote clients and deployed instances."}
        </p>
      </Field>

      <McpConfig transport={resolvedTransport} projectRoot={projectRoot} hint={active.hint} clientLabel={active.label} />

      <ToolList />
    </section>
  );
}

function Field({ step, label, children }: { step: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-4 flex items-baseline gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">{step}</span>
        <span className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      </div>
      {children}
    </div>
  );
}

function subscribeOrigin() { return () => {}; }

function McpConfig({ transport, projectRoot, hint, clientLabel }: {
  transport: "http" | "stdio";
  projectRoot: string;
  hint: string;
  clientLabel: string;
}) {
  const origin = useSyncExternalStore(subscribeOrigin, () => window.location.origin, () => "http://localhost:3000");
  const [token, setToken] = useState("");
  const [creatingToken, setCreatingToken] = useState(false);
  const [tokenError, setTokenError] = useState("");
  const configToken = token || "<YOUR_TICK_TOKEN>";
  const json = useMemo(() => {
    const config = transport === "http"
      ? { type: "http", url: `${origin}/api/mcp`, headers: { Authorization: `Bearer ${configToken}` } }
      : { command: "npx", args: ["tsx", `${projectRoot}/src/mcp/stdio.ts`], env: { TICK_MCP_TOKEN: configToken } };
    return JSON.stringify({ mcpServers: { tick: config } }, null, 2);
  }, [transport, origin, projectRoot, configToken]);

  const claudeCodeCommand = useMemo(() => {
    if (transport === "http") {
      return `claude mcp add --transport http tick ${origin}/api/mcp --header 'Authorization: Bearer ${configToken}'`;
    }
    return `claude mcp add tick --scope user --env TICK_MCP_TOKEN=${configToken} -- npx tsx ${projectRoot}/src/mcp/stdio.ts`;
  }, [transport, origin, projectRoot, configToken]);

  async function generateToken() {
    setCreatingToken(true);
    setTokenError("");
    try {
      const response = await fetch("/api/settings/mcp-token", { method: "POST" });
      if (!response.ok) throw new Error("Could not create a token. Try again.");
      const data = await response.json() as { token: string };
      setToken(data.token);
    } catch (error) {
      setTokenError(error instanceof Error ? error.message : "Could not create a token.");
    } finally { setCreatingToken(false); }
  }

  const [jsonStatus, setJsonStatus] = useState("");
  const [cmdStatus, setCmdStatus] = useState("");

  async function copy(value: string, set: (v: string) => void) {
    try {
      await navigator.clipboard.writeText(value);
      set("Copied");
      setTimeout(() => set(""), 1500);
    } catch {
      set("Select and copy manually below.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border border-outline p-4">
        <p className="text-sm font-medium">Private workspace token</p>
        <p className="text-xs leading-relaxed text-muted">Create a token for your MCP client. Copy the updated config below; the token is only shown during this visit. Creating another replaces your previous token.</p>
        <button type="button" disabled={creatingToken} onClick={() => void generateToken()} className="rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-surface disabled:opacity-50">{creatingToken ? "Creating…" : token ? "Replace token" : "Create token"}</button>
        {tokenError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{tokenError}</p>}
      </div>
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">3</span>
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Paste into {clientLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => void copy(json, setJsonStatus)}
            aria-live="polite"
            className="rounded-lg border border-outline px-3.5 py-2 text-xs font-medium transition hover:bg-control"
          >
            {jsonStatus === "Copied" ? "Copied" : "Copy JSON"}
          </button>
        </div>
        <pre className="max-h-64 overflow-auto rounded-xl border border-outline bg-background px-5 py-5 font-mono text-xs leading-6">{json}</pre>
        <p className="mt-3 text-xs leading-relaxed text-muted">{hint}</p>
        {jsonStatus && jsonStatus !== "Copied" && <p role="status" className="mt-1 text-xs text-muted">{jsonStatus}</p>}
      </div>

      <Disclosure title="Prefer a one-line command? (Claude Code)">
        <div className="flex items-center gap-2">
          <code className="flex-1 overflow-x-auto rounded-lg bg-background px-3 py-2 font-mono text-xs">{claudeCodeCommand}</code>
          <button
            type="button"
            onClick={() => void copy(claudeCodeCommand, setCmdStatus)}
            className="shrink-0 rounded-lg border border-outline px-3 py-1.5 text-xs font-medium transition hover:bg-control"
          >
            {cmdStatus === "Copied" ? "Copied" : "Copy"}
          </button>
        </div>
      </Disclosure>

    </div>
  );
}

function ToolList() {
  return (
    <div>
      <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">What the AI can do</div>
      <ul className="divide-y divide-outline/60 overflow-hidden rounded-xl border border-outline bg-control/30">
        {TOOL_SUMMARY.map((tool) => (
          <li key={tool.name} className="grid grid-cols-[9rem_1fr] items-center gap-4 px-5 py-3">
            <code className="font-mono text-xs text-foreground">{tool.name}</code>
            <span className="text-xs leading-relaxed text-muted">{tool.description}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">
        Plus resources{" "}
        <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px]">todos://list</code>{" "}
        and{" "}
        <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px]">todos://archived</code>.
      </p>
    </div>
  );
}
