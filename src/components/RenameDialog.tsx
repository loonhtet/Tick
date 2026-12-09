"use client";

import { useEffect, useId, useRef, useState } from "react";

export function RenameDialog({
  open,
  title,
  label,
  initialValue,
  maxLength = 60,
  confirmLabel = "Save",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  label: string;
  initialValue: string;
  maxLength?: number;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const inputId = useId();
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [open, initialValue]);

  function submit() {
    const next = value.trim();
    if (!next) return;
    onConfirm(next);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onCancel}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        onCancel();
      }}
      className="fixed inset-0 m-auto h-fit w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-[2rem] border border-white/10 bg-[color-mix(in_srgb,var(--control)_70%,transparent)] p-0 text-foreground shadow-[0_24px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop:bg-black/40 backdrop:backdrop-blur-md"
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex flex-col items-stretch px-7 pt-7 pb-5 text-center"
      >
        <h2 id={titleId} className="text-lg font-medium leading-snug text-foreground">
          {title}
        </h2>
        <label htmlFor={inputId} className="sr-only">{label}</label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={maxLength}
          aria-label={label}
          className="mt-5 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm text-foreground outline-none transition focus:border-white/20 focus:bg-white/10"
        />
        <div className="mt-5 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-foreground transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={!value.trim() || value.trim() === initialValue}
            className="flex-1 rounded-full border border-white/10 bg-foreground px-4 py-3 text-sm font-medium text-surface transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
