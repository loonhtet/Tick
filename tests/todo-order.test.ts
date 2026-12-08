import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { createAuthenticatedFetch } from "./helpers/auth-client";

const base = process.env.TICK_TEST_BASE_URL;

test("task order persists, validates complete project membership, and preserves content", { skip: !base }, async () => {
  const fetch = await createAuthenticatedFetch(base!);
  const projectIds: number[] = [];
  const send = (path: string, body: unknown, method = "POST") => fetch(`${base}${path}`, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const makeProject = async () => {
    const response = await send("/api/projects", { name: `Order test ${randomUUID()}` });
    assert.equal(response.status, 201);
    const { project } = await response.json();
    projectIds.push(project.id);
    return project.id as number;
  };
  const makeTask = async (projectId: number, title: string) => {
    const response = await send("/api/todos", { projectId, title });
    assert.equal(response.status, 201);
    return (await response.json()).todo;
  };
  try {
    const projectId = await makeProject();
    const otherProject = await makeProject();
    const a = await makeTask(projectId, "A");
    const b = await makeTask(projectId, "B");
    const c = await makeTask(projectId, "C");
    const foreign = await makeTask(otherProject, "Foreign task");
    const readOrder = async () => (await (await fetch(`${base}/api/todos?projectId=${projectId}`)).json()).todos.map((todo: { id: number }) => todo.id);
    const reorder = (todoIds: number[]) => send("/api/todos/reorder", { projectId, todoIds }, "PATCH");

    assert.deepEqual(await readOrder(), [c.id, b.id, a.id]);
    assert.equal((await reorder([b.id, a.id, c.id])).status, 200);
    assert.deepEqual(await readOrder(), [b.id, a.id, c.id]);
    const reloaded = (await (await fetch(`${base}/api/todos/${a.id}`)).json()).todo;
    assert.equal(reloaded.title, a.title);
    assert.equal(reloaded.completed, a.completed);
    assert.equal(reloaded.updatedAt, a.updatedAt);
    assert.equal(reloaded.position, 1);

    assert.equal((await reorder([a.id, a.id, c.id])).status, 400);
    assert.equal((await reorder([a.id, c.id])).status, 409);
    assert.equal((await reorder([a.id, c.id, foreign.id])).status, 409);
    assert.deepEqual(await readOrder(), [b.id, a.id, c.id]);
    assert.equal((await (await fetch(`${base}/api/todos/${foreign.id}`)).json()).todo.position, null);

    assert.equal((await send(`/api/todos/${c.id}`, { archived: true }, "PATCH")).status, 200);
    assert.equal((await reorder([a.id, b.id, c.id])).status, 409);
    assert.equal((await send(`/api/todos/${c.id}`, { archived: false }, "PATCH")).status, 200);
    assert.deepEqual(await readOrder(), [b.id, a.id, c.id]);

    const newest = await makeTask(projectId, "New task after ordering");
    assert.deepEqual(await readOrder(), [newest.id, b.id, a.id, c.id]);
    assert.equal((await reorder([b.id, a.id, c.id])).status, 409);
    assert.deepEqual(await readOrder(), [newest.id, b.id, a.id, c.id]);
    assert.equal((await reorder([a.id, newest.id, c.id, b.id])).status, 200);
    assert.deepEqual(await readOrder(), [a.id, newest.id, c.id, b.id]);
  } finally {
    for (const id of projectIds) assert.equal((await fetch(`${base}/api/projects/${id}`, { method: "DELETE" })).status, 200);
  }
});
