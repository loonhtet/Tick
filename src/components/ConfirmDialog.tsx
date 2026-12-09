"use client";

import { useEffect, useId, useRef } from "react";

export type ConfirmTone = "neutral" | "danger";

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "neutral",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const confirmClass =
    tone === "danger"
      ? "border-red-500/40 bg-red-500/90 text-white hover:bg-red-500"
      : "border-white/10 bg-white/5 text-foreground hover:bg-white/10";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={message ? descId : undefined}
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
      <div className="flex flex-col items-stretch px-7 pt-7 pb-5 text-center">
        <h2 id={titleId} className="text-lg font-medium leading-snug text-foreground">
          {title}
        </h2>
        {message && (
          <p id={descId} className="mt-2 text-sm leading-relaxed text-muted">
            {message}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onCancel}
            autoFocus
            className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-foreground transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 rounded-full border px-4 py-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
