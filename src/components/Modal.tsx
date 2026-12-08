"use client";

import { type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";

export function Modal({ dialogRef, title, children }: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  children: ReactNode;
}) {
  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      className="fixed inset-0 m-auto h-[min(42rem,85dvh)] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-[1.75rem] border border-outline bg-surface p-0 text-foreground shadow-panel backdrop:bg-black/20 backdrop:backdrop-blur-sm open:flex open:flex-col"
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
          event.currentTarget.close();
        }
      }}
    >
      <form method="dialog" className="absolute right-4 top-4 z-30">
        <button
          autoFocus
          aria-label={`Close ${title.toLowerCase()}`}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-control text-muted transition hover:bg-control-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted"
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </form>

      {children}
    </dialog>
  );
}
