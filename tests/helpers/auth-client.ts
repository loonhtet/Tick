import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export class AuthTestClient {
  cookies = new Map<string, string>();

  constructor(readonly base: string) {
    const url = new URL(base);
    if (url.protocol !== "https:") {
      throw new Error("Auth integration tests require HTTPS so Secure cookies work in Safari too.");
    }
    if (url.hostname !== "localhost" || url.port !== "3001") {
      throw new Error("Auth integration tests must use the isolated localhost:3001 test server.");
    }
  }

  async request(path: string, init: RequestInit = {}) {
    const response = await fetch(`${this.base}${path}`, {
      ...init, redirect: "manual",
      headers: { Origin: this.base, Cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; "), ...init.headers },
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(";");
      const index = pair.indexOf("=");
      this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    return response;
  }

  json(path: string, body: unknown, method = "POST") {
    return this.request(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  }

  async form(path: string, fields: Record<string, string>) {
    const html = await (await this.request(path)).text();
    const data = new FormData();
    const decode = (value: string) => value.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
    for (const [input] of html.matchAll(/<input\b[^>]*>/g)) {
      const name = input.match(/\bname="([^"]*)"/)?.[1];
      if (name?.startsWith("$ACTION_")) data.append(decode(name), decode(input.match(/\bvalue="([^"]*)"/)?.[1] ?? ""));
    }
    assert.ok([...data.keys()].some((name) => name.startsWith("$ACTION_REF_")), "Server-action form must be rendered");
    for (const [name, value] of Object.entries(fields)) data.set(name, value);
    return this.request(path, { method: "POST", body: data });
  }
}

export async function createAuthenticatedFetch(base: string) {
  const client = new AuthTestClient(base);
  const result = await client.form("/signup", {
    name: "Integration test", email: `tick-test-${randomUUID()}@example.com`,
    password: `Test-only-${randomUUID()}`, dob: "2000-01-01",
  });
  assert.equal(result.status, 303, "Test account signup must succeed");
  return (url: string, init: RequestInit = {}) => {
    const parsed = new URL(url);
    assert.equal(parsed.origin, new URL(base).origin);
    return client.request(parsed.pathname + parsed.search, init);
  };
}
