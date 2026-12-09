import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  clearCompletedTodos,
  createTodo,
  deleteTodo,
  getTodo,
  listTodos,
  toggleTodo,
  updateTodo,
} from "../lib/todos";
import {
  createProject,
  deleteProject,
  ensureDefaultProject,
  listProjects,
  renameProject,
} from "../lib/projects";
import {
  descriptionToPlainText,
  plainTextToDescription,
} from "../lib/task-description";
import type { Todo } from "../db/schema";

type TodoListRow = Awaited<ReturnType<typeof listTodos>>[number];

function formatTodoLine(todo: TodoListRow): string {
  const marker = todo.archived ? "A" : todo.completed ? "x" : " ";
  const project = todo.projectId ? ` (project #${todo.projectId})` : "";
  return `[${marker}] #${todo.id}: ${todo.title}${project}`;
}

function serializeTodo(todo: TodoListRow) {
  return {
    id: todo.id,
    title: todo.title,
    completed: todo.completed,
    archived: todo.archived,
    projectId: todo.projectId,
    createdAt: todo.createdAt.toISOString(),
    updatedAt: todo.updatedAt.toISOString(),
  };
}

function serializeTodoDetails(todo: Todo) {
  return {
    ...serializeTodo(todo),
    description: descriptionToPlainText(todo.description),
  };
}

export function createTickMcpServer(userId: string): McpServer {
  const server = new McpServer({
    name: "tick",
    version: "0.1.0",
  });

  server.registerTool(
    "list_todos",
    {
      title: "List todos",
      description:
        "List tasks in Tick. Optionally filter by list state and/or a project id.",
      inputSchema: {
        filter: z
          .enum(["all", "active", "completed", "archived"])
          .optional()
          .describe(
            "Which list: all (default, excludes archived), active, completed, or archived"
          ),
        projectId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("If set, only tasks in this project are returned"),
      },
    },
    async ({ filter, projectId }) => {
      const items = await listTodos(userId, { filter: filter ?? "all", projectId: projectId ?? null });
      const summary =
        items.length === 0
          ? "No todos found."
          : items.map(formatTodoLine).join("\n");

      return {
        content: [
          {
            type: "text",
            text: `${summary}\n\nJSON:\n${JSON.stringify(items.map(serializeTodo), null, 2)}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "list_projects",
    {
      title: "List projects",
      description: "List all projects in Tick (up to 5).",
      inputSchema: {},
    },
    async () => {
      await ensureDefaultProject(userId);
      const items = await listProjects(userId);
      const summary =
        items.length === 0
          ? "No projects."
          : items.map((p) => `#${p.id}: ${p.name}`).join("\n");
      return {
        content: [
          {
            type: "text",
            text: `${summary}\n\nJSON:\n${JSON.stringify(items, null, 2)}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "create_project",
    {
      title: "Create project",
      description: "Create a new project (max 5).",
      inputSchema: {
        name: z.string().trim().min(1).max(24).describe("Project name (max 24 chars)"),
      },
    },
    async ({ name }) => {
      try {
        const created = await createProject(userId, name);
        return {
          content: [{ type: "text", text: `Created project #${created.id}: ${created.name}` }],
        };
      } catch (err) {
        return {
          isError: true,
          content: [{ type: "text", text: err instanceof Error ? err.message : "Failed to create project." }],
        };
      }
    }
  );

  server.registerTool(
    "rename_project",
    {
      title: "Rename project",
      description: "Rename an existing project.",
      inputSchema: {
        id: z.number().int().positive().describe("Project id"),
        name: z.string().trim().min(1).max(24).describe("New project name (max 24 chars)"),
      },
    },
    async ({ id, name }) => {
      const updated = await renameProject(userId, id, name);
      if (!updated) {
        return { isError: true, content: [{ type: "text", text: `Project #${id} not found.` }] };
      }
      return { content: [{ type: "text", text: `Renamed project #${updated.id}: ${updated.name}` }] };
    }
  );

  server.registerTool(
    "delete_project",
    {
      title: "Delete project",
      description: "Delete a project and all of its tasks.",
      inputSchema: {
        id: z.number().int().positive().describe("Project id"),
      },
    },
    async ({ id }) => {
      const deleted = await deleteProject(userId, id);
      if (!deleted) {
        return { isError: true, content: [{ type: "text", text: `Project #${id} not found.` }] };
      }
      return { content: [{ type: "text", text: `Deleted project #${deleted.id}: ${deleted.name}` }] };
    }
  );

  server.registerTool(
    "add_todo",
    {
      title: "Add todo",
      description: "Create a new task in Tick, optionally in a specific project and with a plain-text description.",
      inputSchema: {
        title: z
          .string()
          .trim()
          .min(1, "Title cannot be empty")
          .max(500)
          .describe("Title of the task to add"),
        description: z
          .string()
          .max(100000)
          .optional()
          .describe("Optional plain-text description (newlines become paragraphs)"),
        projectId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Optional project id; omit to use the default project"),
      },
    },
    async ({ title, description, projectId }) => {
      const targetProjectId = projectId ?? (await ensureDefaultProject(userId)).id;
      const created = await createTodo(
        userId,
        title,
        description && description.trim() ? plainTextToDescription(description) : undefined,
        targetProjectId
      );
      return {
        content: [
          {
            type: "text",
            text: `Added ${formatTodoLine(created)}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "toggle_todo",
    {
      title: "Toggle todo",
      description:
        "Mark a todo complete or incomplete by ID. Omit `completed` to flip its current state.",
      inputSchema: {
        id: z.number().int().positive().describe("Numeric ID of the todo"),
        completed: z
          .boolean()
          .optional()
          .describe("Explicit completion state; omit to toggle"),
      },
    },
    async ({ id, completed }) => {
      const updated = await toggleTodo(userId, id, completed);
      if (!updated) {
        return {
          isError: true,
          content: [{ type: "text", text: `Todo #${id} not found.` }],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: `Updated ${formatTodoLine(updated)}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "update_todo",
    {
      title: "Update todo",
      description:
        "Update a todo's title, description, completion, or archive flag. Supply any subset of fields.",
      inputSchema: {
        id: z.number().int().positive().describe("Numeric ID of the todo"),
        title: z
          .string()
          .trim()
          .min(1, "Title cannot be empty")
          .max(500)
          .optional()
          .describe("New title"),
        description: z
          .string()
          .max(100000)
          .optional()
          .describe("Plain-text description (replaces the existing one; empty string clears it)"),
        completed: z.boolean().optional().describe("Mark complete/incomplete"),
        archived: z.boolean().optional().describe("Archive or restore the task"),
        projectId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Move the task into this project"),
      },
    },
    async ({ id, title, description, completed, archived, projectId }) => {
      if (
        title === undefined &&
        description === undefined &&
        completed === undefined &&
        archived === undefined &&
        projectId === undefined
      ) {
        return {
          isError: true,
          content: [{ type: "text", text: "Provide at least one field to update." }],
        };
      }
      const updated = await updateTodo(userId, id, {
        title,
        completed,
        archived,
        projectId,
        description: description === undefined ? undefined : plainTextToDescription(description),
      });
      if (!updated) {
        return {
          isError: true,
          content: [{ type: "text", text: `Todo #${id} not found.` }],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: `Updated ${formatTodoLine(updated)}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "get_todo",
    {
      title: "Get todo",
      description: "Fetch one task with its full description (plain text).",
      inputSchema: {
        id: z.number().int().positive().describe("Numeric ID of the todo"),
      },
    },
    async ({ id }) => {
      const todo = await getTodo(userId, id);
      if (!todo) {
        return {
          isError: true,
          content: [{ type: "text", text: `Todo #${id} not found.` }],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(serializeTodoDetails(todo), null, 2),
          },
        ],
      };
    }
  );

  server.registerTool(
    "archive_todo",
    {
      title: "Archive todo",
      description: "Move a task to the Archived list without deleting it.",
      inputSchema: {
        id: z.number().int().positive().describe("Numeric ID of the todo"),
      },
    },
    async ({ id }) => {
      const updated = await updateTodo(userId, id, { archived: true });
      if (!updated) {
        return {
          isError: true,
          content: [{ type: "text", text: `Todo #${id} not found.` }],
        };
      }
      return {
        content: [{ type: "text", text: `Archived ${formatTodoLine(updated)}` }],
      };
    }
  );

  server.registerTool(
    "unarchive_todo",
    {
      title: "Unarchive todo",
      description: "Restore an archived task back to the active lists.",
      inputSchema: {
        id: z.number().int().positive().describe("Numeric ID of the todo"),
      },
    },
    async ({ id }) => {
      const updated = await updateTodo(userId, id, { archived: false });
      if (!updated) {
        return {
          isError: true,
          content: [{ type: "text", text: `Todo #${id} not found.` }],
        };
      }
      return {
        content: [{ type: "text", text: `Restored ${formatTodoLine(updated)}` }],
      };
    }
  );

  server.registerTool(
    "delete_todo",
    {
      title: "Delete todo",
      description: "Delete a todo by ID.",
      inputSchema: {
        id: z.number().int().positive().describe("Numeric ID of the todo"),
      },
    },
    async ({ id }) => {
      const deleted = await deleteTodo(userId, id);
      if (!deleted) {
        return {
          isError: true,
          content: [{ type: "text", text: `Todo #${id} not found.` }],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: `Deleted #${deleted.id}: ${deleted.title}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "clear_completed",
    {
      title: "Clear completed todos",
      description: "Delete all completed todos from Tick.",
      inputSchema: {},
    },
    async () => {
      const deleted = await clearCompletedTodos(userId);
      return {
        content: [
          {
            type: "text",
            text:
              deleted.length === 0
                ? "No completed todos to clear."
                : `Cleared ${deleted.length} completed todo(s).`,
          },
        ],
      };
    }
  );

  server.registerResource(
    "todos",
    "todos://list",
    {
      title: "Tick Todo List",
      description: "All active (non-archived) todos stored in Tick.",
      mimeType: "application/json",
    },
    async (uri) => {
      const items = await listTodos(userId, "all");
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(items.map(serializeTodo), null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    "archived-todos",
    "todos://archived",
    {
      title: "Tick Archived Todos",
      description: "All archived todos stored in Tick.",
      mimeType: "application/json",
    },
    async (uri) => {
      const items = await listTodos(userId, "archived");
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(items.map(serializeTodo), null, 2),
          },
        ],
      };
    }
  );

  return server;
}
