import assert from "node:assert/strict";
import test from "node:test";
import { descriptionSchema, emptyDescription } from "./task-description";

test("accepts formatted text, headings, and nested lists", () => {
  const description = { type: "doc", content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Steps" }] },
    { type: "paragraph", content: [{ type: "text", text: "Remember this", marks: [{ type: "bold" }, { type: "italic" }] }] },
    { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "First step" }] }] }] },
  ] };
  assert.equal(descriptionSchema.safeParse(description).success, true);
  assert.deepEqual(descriptionSchema.parse(emptyDescription), emptyDescription);
});

test("rejects executable nodes, unsupported marks, and invalid document structure", () => {
  for (const description of [
    { type: "doc", content: [{ type: "script", attrs: { src: "https://example.com" } }] },
    { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "link", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }] },
    { type: "doc", content: [{ type: "text", text: "Invalid root content" }] },
    { type: "paragraph" },
    null,
  ]) assert.equal(descriptionSchema.safeParse(description).success, false);
});

test("bounds document size and nesting", () => {
  assert.equal(descriptionSchema.safeParse({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a".repeat(100001) }] }] }).success, false);
  let nested: unknown = { type: "paragraph" };
  for (let depth = 0; depth < 25; depth++) nested = { type: "bulletList", content: [{ type: "listItem", content: [nested] }] };
  assert.equal(descriptionSchema.safeParse({ type: "doc", content: [nested] }).success, false);
});


test("preserves all three heading levels", () => {
  for (const level of [1, 2, 3]) {
    const document = { type: "doc", content: [{ type: "heading", attrs: { level }, content: [{ type: "text", text: `Heading ${level}` }] }] };
    assert.deepEqual(JSON.parse(JSON.stringify(descriptionSchema.parse(document))), document);
  }
});
