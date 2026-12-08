import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { createAuthenticatedFetch } from "./helpers/auth-client";

const base = process.env.TICK_TEST_BASE_URL;

test("creates a new task with rich text in one request", { skip: !base }, async () => {
  const fetch = await createAuthenticatedFetch(base!);
  const title = `Expanded task test ${randomUUID()}`;
  const description = { type: "doc", content: [{ type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Initial details" }] }] };
  const create = (body: unknown) => fetch(`${base}/api/todos`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await create({ title, description: { type: "script" } })).status, 400);
  const created = await create({ title, description });
  assert.equal(created.status, 201);
  const { todo } = await created.json();
  const endpoint = `${base}/api/todos/${todo.id}`;
  try {
    assert.equal(todo.title, title);
    assert.deepEqual(todo.description, description);
    const reloaded = (await (await fetch(endpoint)).json()).todo;
    assert.deepEqual(reloaded.description, description);
    const matching = (await (await fetch(`${base}/api/todos`)).json()).todos.filter((item: { title: string }) => item.title === title);
    assert.equal(matching.length, 1);
  } finally {
    assert.equal((await fetch(endpoint, { method: "DELETE" })).status, 200);
  }
});

test("task descriptions persist and old task operations preserve them", { skip: !base }, async () => {
  const fetch = await createAuthenticatedFetch(base!);
  const created = await fetch(`${base}/api/todos`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: `Task details test ${randomUUID()}` }),
  });
  assert.equal(created.status, 201);
  const { todo } = await created.json();
  const endpoint = `${base}/api/todos/${todo.id}`;
  const patch = (body: unknown) => fetch(endpoint, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  try {
    assert.equal(todo.description, null);
    const description = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Saved detail", marks: [{ type: "bold" }] }] }] };
    const saved = await patch({ description });
    assert.equal(saved.status, 200);
    assert.deepEqual((await saved.json()).todo.description, description);
    assert.equal((await patch({ completed: true })).status, 200);
    assert.equal((await patch({ title: "Renamed integration fixture" })).status, 200);
    const reloaded = (await (await fetch(endpoint)).json()).todo;
    assert.equal(reloaded.completed, true);
    assert.equal(reloaded.title, "Renamed integration fixture");
    assert.deepEqual(reloaded.description, description);
    const invalid = await patch({ description: { type: "doc", content: [{ type: "script" }] } });
    assert.equal(invalid.status, 400);
    const afterInvalid = (await (await fetch(endpoint)).json()).todo;
    assert.deepEqual(afterInvalid.description, description);
    const list = await (await fetch(`${base}/api/todos`)).json();
    assert.ok(list.todos.some((item: { id: number }) => item.id === todo.id));
    assert.equal("description" in list.todos.find((item: { id: number }) => item.id === todo.id), false);
    assert.equal((await fetch(`${base}/api/todos/invalid`)).status, 400);
  } finally {
    assert.equal((await fetch(endpoint, { method: "DELETE" })).status, 200);
    assert.equal((await fetch(endpoint)).status, 404);
  }
});
