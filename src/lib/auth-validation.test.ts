import assert from "node:assert/strict";
import test from "node:test";
import { loginSchema, signupSchema } from "./auth/validation";

test("auth validates credentials without modifying passwords", () => {
  const password = " keep my spaces ";
  assert.equal(loginSchema.parse({ email: "person@example.com", password }).password, password);
  assert.equal(loginSchema.safeParse({ email: "invalid", password }).success, false);
  assert.equal(loginSchema.safeParse({ email: "person@example.com", password: "" }).success, false);
});

test("signup requires a real date of birth, name, and a supported password length", () => {
  const input = { name: "Test", email: "person@example.com", password: "Test password 123", dob: "2000-02-29" };
  assert.equal(signupSchema.safeParse(input).success, true);
  for (const dob of ["", "2001-02-29", "2000-02-31", "2999-01-01"]) {
    assert.equal(signupSchema.safeParse({ ...input, dob }).success, false);
  }
  assert.equal(signupSchema.safeParse({ ...input, name: " " }).success, false);
  assert.equal(signupSchema.safeParse({ ...input, password: "short" }).success, false);
});
