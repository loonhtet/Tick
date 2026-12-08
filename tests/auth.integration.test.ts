import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { AuthTestClient } from "./helpers/auth-client";

const base = process.env.AUTH_TEST_BASE_URL;
if (base && (new URL(base).hostname !== "localhost" || new URL(base).port !== "3001")) {
  throw new Error("Auth integration tests must use the isolated localhost:3001 test server.");
}


test("auth forms, session persistence, sign-out, and private API/MCP workspaces", { skip: !base, timeout: 120000 }, async () => {
  const anonymous = new AuthTestClient(base!);
  assert.equal((await anonymous.request("/api/todos")).status, 401);
  assert.equal((await anonymous.request("/api/projects")).status, 401);
  assert.equal((await anonymous.request("/api/settings/auto-archive")).status, 401);
  assert.equal((await anonymous.json("/api/settings/mcp-token", {})).status, 401);
  assert.equal((await anonymous.json("/api/mcp", {})).status, 401);
  const protectedPage = await anonymous.request("/app/todo");
  assert.equal(protectedPage.status, 307);
  assert.ok(protectedPage.headers.get("location")?.includes("/login"));

  const a = new AuthTestClient(base!);
  const b = new AuthTestClient(base!);
  const suffix = randomUUID();
  const credentials = { email: `tick-auth-a-${suffix}@example.com`, password: `Test-only-${randomUUID()}` };
  const signup = await a.form("/signup", { ...credentials, name: "Auth test A", dob: "2000-02-29" });
  assert.equal(signup.status, 303, (await signup.text()).match(/role="alert"[^>]*>([^<]*)/)?.[1] || "Signup must redirect after creating the account");
  assert.ok(signup.headers.get("location")?.endsWith("/signup/success"));
  assert.equal((await a.request("/app/todo")).status, 200);
  assert.equal((await a.request("/app/todo")).status, 200, "Session survives another page load");
  const signupB = await b.form("/signup", { email: `tick-auth-b-${suffix}@example.com`, password: `Test-only-${randomUUID()}`, name: "Auth test B", dob: "2001-01-01" });
  assert.equal(signupB.status, 303, (await signupB.text()).match(/role="alert"[^>]*>([^<]*)/)?.[1] || "Second signup must redirect");

  const projectsA = (await (await a.request("/api/projects")).json()).projects;
  const projectsB = (await (await b.request("/api/projects")).json()).projects;
  assert.equal(projectsA.length, 1);
  assert.equal(projectsB.length, 1);
  assert.notEqual(projectsA[0].id, projectsB[0].id);
  const response = await a.json("/api/todos", { title: "Private A", projectId: projectsA[0].id });
  assert.equal(response.status, 201);
  const { todo } = await response.json();
  assert.equal((await (await b.request("/api/todos")).json()).todos.length, 0);
  assert.equal((await b.request(`/api/todos/${todo.id}`)).status, 404);
  assert.equal((await b.json(`/api/todos/${todo.id}`, { title: "Forbidden" }, "PATCH")).status, 404);
  assert.equal((await b.request(`/api/todos/${todo.id}`, { method: "DELETE" })).status, 404);
  assert.equal((await b.json(`/api/projects/${projectsA[0].id}`, { name: "Forbidden" }, "PATCH")).status, 404);
  assert.equal((await b.request(`/api/projects/${projectsA[0].id}`, { method: "DELETE" })).status, 404);
  assert.equal((await b.json("/api/todos", { title: "Forbidden", projectId: projectsA[0].id })).status, 404);
  assert.equal((await a.json(`/api/todos/${todo.id}`, { projectId: projectsB[0].id }, "PATCH")).status, 404);
  assert.equal((await b.json("/api/todos/reorder", { projectId: projectsA[0].id, todoIds: [todo.id] }, "PATCH")).status, 409);

  assert.equal((await a.json("/api/settings/auto-archive", { enabled: true, hours: 6 }, "PUT")).status, 200);
  assert.equal((await b.json("/api/settings/auto-archive", { enabled: false, hours: 24 }, "PUT")).status, 200);
  assert.deepEqual(await (await a.request("/api/settings/auto-archive")).json(), { enabled: true, hours: 6 });
  assert.deepEqual(await (await b.request("/api/settings/auto-archive")).json(), { enabled: false, hours: 24 });

  const { token } = await (await a.json("/api/settings/mcp-token", {})).json();
  assert.match(token, /^tick_/);
  const mcp = (key: string, body: unknown) => anonymous.request("/api/mcp", { method: "POST", headers: { Authorization: `Bearer ${key}`, Accept: "application/json, text/event-stream", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await mcp(token, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_todo", arguments: { id: todo.id } } });
  assert.equal(result.status, 200);
  assert.equal((await result.json()).result.isError, undefined);
  const tokenB = (await (await b.json("/api/settings/mcp-token", {})).json()).token;
  const foreign = await mcp(tokenB, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_todo", arguments: { id: todo.id } } });
  assert.equal((await foreign.json()).result.isError, true);
  await a.json("/api/settings/mcp-token", {});
  assert.equal((await mcp(token, { jsonrpc: "2.0", id: 3, method: "tools/list" })).status, 401);

  const logout = await a.form("/app/todo", {});
  assert.equal(logout.status, 303);
  assert.equal((await a.request("/api/todos")).status, 401);
  const wrongPassword = await a.form("/login", { ...credentials, password: "incorrect-password" });
  assert.equal(wrongPassword.status, 200);
  assert.match(await wrongPassword.text(), /Email or password is incorrect/);
  const login = await a.form("/login", credentials);
  assert.equal(login.status, 303, (await login.text()).match(/role="alert"[^>]*>([^<]*)/)?.[1] || "Login must redirect");
  assert.ok(login.headers.get("location")?.endsWith("/app/todo"));
  assert.equal((await (await a.request("/api/todos")).json()).todos[0].id, todo.id);
});
