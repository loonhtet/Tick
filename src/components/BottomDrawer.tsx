"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";

export function BottomDrawer({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <>
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onPointerDown={onClose}
        className="fixed inset-y-0 right-0 left-0 z-20 bg-black/30 backdrop-blur-md transition-[left] duration-250 motion-reduce:transition-none md:left-[var(--sidebar-width)]"
      />
      <motion.section
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        initial={{ y: reduceMotion ? 0 : "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduceMotion ? 0 : "100%", opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.3, ease: "easeInOut" }}
        className="fixed right-0 bottom-0 left-0 z-30 flex h-[90dvh] flex-col overflow-hidden rounded-t-[2rem] border border-outline bg-surface text-foreground transition-[left] duration-250 motion-reduce:transition-none md:left-[var(--sidebar-width)]"
      >
        <div aria-hidden="true" className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-outline-strong" />
        <h2 id={titleId} className="sr-only">{title}</h2>
        {children}
      </motion.section>
    </>,
    document.body,
  );
}
