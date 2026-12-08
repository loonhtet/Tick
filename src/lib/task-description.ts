import { getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { z } from "zod";

export const taskEditorExtensions = [StarterKit.configure({
  heading: { levels: [1, 2, 3] },
  link: false,
  underline: false,
  strike: false,
  code: false,
  codeBlock: false,
  horizontalRule: false,
  blockquote: false,
})];

export const emptyDescription: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export function plainTextToDescription(text: string): JSONContent {
  const lines = text.split(/\r?\n/);
  const content: JSONContent[] = lines.map((line) => {
    const trimmed = line.length === 0;
    return trimmed
      ? { type: "paragraph" }
      : { type: "paragraph", content: [{ type: "text", text: line }] };
  });
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

export function descriptionToPlainText(doc: JSONContent | null | undefined): string {
  if (!doc) return "";
  const parts: string[] = [];
  const walk = (node: JSONContent) => {
    if (node.type === "text" && typeof node.text === "string") parts.push(node.text);
    else if (Array.isArray(node.content)) node.content.forEach(walk);
    if (node.type === "paragraph" || node.type === "heading" || node.type === "listItem") parts.push("\n");
  };
  walk(doc);
  return parts.join("").replace(/\n+$/g, "").trim();
}
const schema = getSchema(taskEditorExtensions);

export const descriptionSchema = z.unknown().transform((value, context): JSONContent => {
  try {
    // Bound nesting before ProseMirror parses the document recursively.
    const stack = [{ node: value, depth: 0 }];
    let nodes = 0;
    while (stack.length) {
      const { node, depth } = stack.pop()!;
      if (!node || typeof node !== "object" || Array.isArray(node) || depth > 20 || ++nodes > 5000) {
        throw new Error("Invalid document");
      }
      const content = (node as JSONContent).content;
      if (content !== undefined) {
        if (!Array.isArray(content)) throw new Error("Invalid content");
        stack.push(...content.map((child) => ({ node: child, depth: depth + 1 })));
      }
    }
    if ((value as JSONContent).type !== "doc" || JSON.stringify(value).length > 100000) {
      throw new Error("Description is too large");
    }
    const document = schema.nodeFromJSON(value);
    document.check();
    return document.toJSON();
  } catch {
    context.addIssue({ code: "custom", message: "Use a valid description of 100,000 characters or fewer." });
    return z.NEVER;
  }
});
