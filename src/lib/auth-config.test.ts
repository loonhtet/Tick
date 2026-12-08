import assert from "node:assert/strict";
import test from "node:test";
import { getNeonAuthBaseUrl } from "./auth/config";

test("auth base URL accepts the Neon auth path and normalizes surrounding whitespace", () => {
  const url = "https://ep-example.neonauth.example.com/neondb/auth";
  assert.equal(getNeonAuthBaseUrl(` ${url}/ `), url);
});

test("auth base URL rejects missing and malformed configuration without exposing its value", () => {
  for (const value of [undefined, "", "not-a-url", "https://example.com/neondb/aut", "https://example.com", "http://example.com/neondb/auth", "https://example.com/neondb/auth?token=private-value"]) {
    assert.throws(() => getNeonAuthBaseUrl(value), (error: Error) => error.message.includes("NEON_AUTH_BASE_URL") && !error.message.includes("private-value"));
  }
});
