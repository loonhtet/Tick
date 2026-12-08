import { z } from "zod";

export const todoOrderSchema = z.object({
  projectId: z.number().int().positive(),
  todoIds: z.array(z.number().int().positive()).min(1).max(5000)
    .refine((ids) => new Set(ids).size === ids.length, "Task IDs must be unique."),
});

export function moveTodo<T extends { id: number }>(items: T[], id: number, direction: -1 | 1): T[] {
  const from = items.findIndex((item) => item.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}
