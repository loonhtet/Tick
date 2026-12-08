"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function TaskCheckbox({
  completed,
  ariaLabel,
  onToggle,
}: {
  completed: boolean;
  ariaLabel: string;
  onToggle: () => void;
}) {
  const reduce = useReducedMotion();

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-pressed={completed}
      className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
        completed
          ? "border-outline-strong bg-foreground text-surface"
          : "border-outline-strong bg-surface hover:border-muted"
      }`}
    >
      <AnimatePresence>
        {completed && !reduce && (
          <motion.span
            key="burst"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          >
            <svg viewBox="-16 -16 32 32" className="h-full w-full overflow-visible">
              {Array.from({ length: 8 }).map((_, i) => {
                const angle = (i / 8) * Math.PI * 2;
                const x = Math.cos(angle);
                const y = Math.sin(angle);
                return (
                  <motion.line
                    key={i}
                    x1={x * 4}
                    y1={y * 4}
                    x2={x * 4}
                    y2={y * 4}
                    stroke="currentColor"
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    initial={{
                      x1: x * 3,
                      y1: y * 3,
                      x2: x * 3,
                      y2: y * 3,
                      opacity: 0,
                    }}
                    animate={{
                      x1: x * 7,
                      y1: y * 7,
                      x2: x * 13,
                      y2: y * 13,
                      opacity: [0, 1, 0],
                    }}
                    transition={{ duration: 0.5, ease: "easeOut", delay: 0.02 * i }}
                  />
                );
              })}
            </svg>
          </motion.span>
        )}
      </AnimatePresence>

      <motion.span
        aria-hidden="true"
        className="flex items-center justify-center"
        animate={completed ? { scale: reduce ? 1 : [0.6, 1.25, 1] } : { scale: 1 }}
        transition={{ duration: 0.35, ease: [0.2, 0.9, 0.3, 1.2] }}
      >
        {completed && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <motion.polyline
              points="20 6 9 17 4 12"
              initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </svg>
        )}
      </motion.span>
    </button>
  );
}
