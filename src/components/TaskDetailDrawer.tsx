"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import { Check, Heading1, Heading2, Heading3, List, ListOrdered, Plus } from "lucide-react";
import { BottomDrawer } from "./BottomDrawer";
import { BoldIcon } from "./icons/bold";
import { ItalicIcon } from "./icons/italic";
import { Spinner } from "./Spinner";
import { descriptionSchema, emptyDescription, taskEditorExtensions } from "@/lib/task-description";
import type { TodoItem } from "./TickApp";

type TodoDetails = TodoItem & { description: JSONContent | null };

export function TaskDetailDrawer({ todoId, initialTitle = "", projectId, onClose, onSaved }: {
  todoId: number | null;
  initialTitle?: string;
  projectId?: number | null;
  onClose: () => void;
  onSaved: (todo: TodoItem) => void;
}) {
  const [todo, setTodo] = useState<TodoDetails | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const closeIntentRef = useRef<() => void>(onClose);
  closeIntentRef.current = onClose;

  useEffect(() => {
    if (todoId === null) return;
    setTodo(null);
    setError("");
    const controller = new AbortController();
    fetch(`/api/todos/${todoId}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load task details.");
        setTodo(data.todo);
      })
      .catch((err: Error) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [todoId, attempt]);

  const drawerTitle = todoId === null ? "New task" : "Task details";

  return (
    <BottomDrawer title={drawerTitle} onClose={() => closeIntentRef.current()}>
      {todoId === null ? (
        <TaskDetailsEditor initialTitle={initialTitle} projectId={projectId ?? null} onClose={onClose} onSaved={onSaved} closeIntentRef={closeIntentRef} />
      ) : todo ? (
        <TaskDetailsEditor key={todo.id} todo={todo} projectId={projectId ?? null} onClose={onClose} onSaved={onSaved} closeIntentRef={closeIntentRef} />
      ) : (
        <div className="mx-auto w-full max-w-3xl px-6 py-8 text-sm text-muted">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
                className="mt-4 rounded-xl bg-control px-4 py-2 text-foreground"
              >
                Try again
              </button>
            </>
          ) : (
            <p role="status">Loading task details…</p>
          )}
        </div>
      )}
    </BottomDrawer>
  );
}

function TaskDetailsEditor({ todo, initialTitle = "", projectId = null, onClose, onSaved, closeIntentRef }: {
  todo?: TodoDetails;
  initialTitle?: string;
  projectId?: number | null;
  onClose: () => void;
  onSaved: (todo: TodoItem) => void;
  closeIntentRef?: React.MutableRefObject<() => void>;
}) {
  const [title, setTitle] = useState(todo?.title ?? initialTitle);
  const [description, setDescription] = useState<JSONContent>(todo?.description ?? emptyDescription);
  const [baseline, setBaseline] = useState({ title: todo?.title ?? initialTitle, description: JSON.stringify(todo?.description ?? emptyDescription) });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const editor = useEditor({
    extensions: taskEditorExtensions,
    content: todo?.description ?? emptyDescription,
    immediatelyRender: false,
    autofocus: !todo && !initialTitle.trim() ? false : "end",
    editorProps: { attributes: { class: "task-description-editor", role: "textbox", "aria-label": "Task description", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => { setDescription(editor.getJSON()); setSaved(false); },
  });
  const formatting = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      heading1: editor?.isActive("heading", { level: 1 }) ?? false,
      heading2: editor?.isActive("heading", { level: 2 }) ?? false,
      heading3: editor?.isActive("heading", { level: 3 }) ?? false,
      bullets: editor?.isActive("bulletList") ?? false,
      numbered: editor?.isActive("orderedList") ?? false,
    }),
  });
  const dirty = title.trim() !== baseline.title || JSON.stringify(description) !== baseline.description;
  const requestClose = useCallback(() => {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }, [dirty, saving, onClose]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    const parsed = descriptionSchema.safeParse(description);
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    if (!title.trim()) { setError("Give this task a title."); return; }
    const patch: { title: string; description: JSONContent; projectId?: number | null } = { title: title.trim(), description: parsed.data };
    if (!todo && projectId != null) patch.projectId = projectId;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(todo ? `/api/todos/${todo.id}` : "/api/todos", { method: todo ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save task details.");
      setBaseline({ title: patch.title, description: JSON.stringify(patch.description) });
      setSaved(true);
      setConfirmDiscard(false);
      onSaved(data.todo);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save task details.");
    } finally { setSaving(false); }
  }

  const controls = [
    { label: "Bold", active: formatting?.bold, icon: <BoldIcon size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleBold().run() },
    { label: "Italic", active: formatting?.italic, icon: <ItalicIcon size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleItalic().run() },
    { label: "Heading 1", active: formatting?.heading1, icon: <Heading1 size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "Heading 2", active: formatting?.heading2, icon: <Heading2 size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Heading 3", active: formatting?.heading3, icon: <Heading3 size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Bullet list", active: formatting?.bullets, icon: <List size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", active: formatting?.numbered, icon: <ListOrdered size={18} aria-hidden="true" />, run: () => editor?.chain().focus().toggleOrderedList().run() },
  ];

  useEffect(() => {
    if (!closeIntentRef) return;
    closeIntentRef.current = requestClose;
  }, [closeIntentRef, requestClose]);

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="w-full px-6 py-6 sm:px-10 sm:py-8">
          <label className="sr-only" htmlFor="task-detail-title">Task title</label>
          <input id="task-detail-title" autoFocus={!todo && !initialTitle.trim()} placeholder="Task title" value={title} maxLength={500} onChange={(event) => { setTitle(event.target.value); setSaved(false); }} className="mb-4 w-full rounded-lg bg-transparent py-2 text-2xl font-semibold tracking-tight border-0 outline-none ring-0 focus:ring-0 placeholder:text-muted sm:text-3xl" />

          <EditorContent editor={editor} />
        </div>
      </div>
      <footer className="shrink-0 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:items-end">
          <div role="group" aria-label="Text formatting" className="flex w-fit flex-wrap gap-1 rounded-2xl border border-outline bg-control p-1.5 shadow-sm">
            {controls.map((control) => (
              <button key={control.label} type="button" title={control.label} aria-label={control.label} aria-pressed={control.active} disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={control.run} className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-muted ${control.active ? "bg-control text-foreground shadow-sm" : "text-muted hover:bg-control hover:text-foreground"}`}>
                {control.icon}
              </button>
            ))}
          </div>
          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-3">
          <div className="hidden text-xs text-muted sm:block" role={error ? "alert" : "status"}>{error || (saved && !dirty ? "Changes saved" : "")}</div>
          {confirmDiscard ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setConfirmDiscard(false)} className="rounded-xl bg-control px-4 py-2.5 text-sm">Keep editing</button>
              <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm text-red-600 dark:text-red-400">Discard changes</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || (todo ? !dirty : false) || !title.trim()}
              aria-label={!todo ? "Create" : saved && !dirty ? "Saved" : "Save"}
              title={!todo ? "Create" : saved && !dirty ? "Saved" : "Save"}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-foreground text-sm font-medium text-surface transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 sm:h-auto sm:w-auto sm:min-w-28 sm:px-5 sm:py-3"
            >
              {saving ? (
                <Spinner size={16} />
              ) : (
                <>
                  <span className="sm:hidden" aria-hidden>
                    {!todo ? <Plus size={18} /> : <Check size={18} />}
                  </span>
                  <span className="hidden sm:inline">
                    {!todo ? "Create" : saved && !dirty ? "Saved" : "Save"}
                  </span>
                </>
              )}
            </button>
          )}
          </div>
        </div>
      </footer>
    </>
  );
}
