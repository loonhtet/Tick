import assert from "node:assert/strict";
import test from "node:test";
import { moveTodo, todoOrderSchema } from "./todo-order";

test("keyboard moves preserve task objects and the source order", () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const moved = moveTodo(items, 2, -1);
  assert.deepEqual(moved.map((item) => item.id), [2, 1, 3]);
  assert.equal(moved[0], items[1]);
  assert.deepEqual(items.map((item) => item.id), [1, 2, 3]);
  assert.deepEqual(moveTodo(moved, 2, 1), items);
});

test("moves at list edges and unknown IDs leave the order unchanged", () => {
  const items = [{ id: 1 }, { id: 2 }];
  assert.equal(moveTodo(items, 1, -1), items);
  assert.equal(moveTodo(items, 2, 1), items);
  assert.equal(moveTodo(items, 99, 1), items);
});

test("order payloads require a project and a bounded, unique list of task IDs", () => {
  assert.equal(todoOrderSchema.safeParse({ projectId: 1, todoIds: [2, 1] }).success, true);
  for (const payload of [
    { projectId: 0, todoIds: [1] },
    { projectId: 1, todoIds: [] },
    { projectId: 1, todoIds: [1, 1] },
    { projectId: 1, todoIds: [1.5] },
    { projectId: 1, todoIds: Array.from({ length: 5001 }, (_, index) => index + 1) },
  ]) assert.equal(todoOrderSchema.safeParse(payload).success, false);
});
