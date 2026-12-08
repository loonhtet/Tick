"use client";

import { motion, useReducedMotion } from "motion/react";

export function ProgressSummary({ total, done }: { total: number; done: number }) {
  const reduceMotion = useReducedMotion();
  const active = total - done;
  const progress = total === 0 ? 0 : done / total;
  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const complete = total > 0 && done === total;

  const label =
    total === 0
      ? "No tasks yet"
      : complete
        ? "All done"
        : `${active} left · ${done} done`;

  return (
    <div className="mt-2.5 inline-flex h-7 items-center gap-2 rounded-full border border-outline bg-control/60 pr-3 pl-1.5 text-xs text-muted">
      <div className="relative flex h-5 w-5 items-center justify-center">
        <svg viewBox="0 0 20 20" className="h-5 w-5 -rotate-90" aria-hidden="true">
          <circle
            cx="10"
            cy="10"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="2"
          />
          <motion.circle
            cx="10"
            cy="10"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - progress) }}
            transition={{ duration: reduceMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
            className={complete ? "text-emerald-500" : "text-foreground"}
          />
        </svg>
        {complete && (
          <motion.svg
            key="check"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute h-3 w-3 text-emerald-500"
            initial={{ scale: reduceMotion ? 1 : 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.4, type: "spring", stiffness: 500, damping: 20 }}
            aria-hidden="true"
          >
            <path d="M5 12l4 4 10-10" />
          </motion.svg>
        )}
      </div>
      <motion.span
        key={label}
        initial={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
        className="tabular-nums whitespace-nowrap"
      >
        {label}
      </motion.span>
    </div>
  );
}
