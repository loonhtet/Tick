"use client";

import { useState, type ReactNode } from "react";
import { GripVertical } from "lucide-react";
import { Reorder, useDragControls, useReducedMotion } from "motion/react";

export function DraggableTodoRow({ id, title, busy, onStart, onEnd, onMove, children }: {
  id: number;
  title: string;
  busy: boolean;
  onStart: () => boolean;
  onEnd: () => void;
  onMove: (id: number, direction: -1 | 1) => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const reduceMotion = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  return (
    <Reorder.Item
      value={id}
      tabIndex={-1}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => {
        if (!onStart()) { controls.cancel(); return; }
        setDragging(true);
      }}
      onDragEnd={() => { setDragging(false); onEnd(); }}
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
      whileDrag={{ boxShadow: "0 12px 30px rgba(0,0,0,0.15)", scale: reduceMotion ? 1 : 1.015 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
      className="group relative flex items-center gap-3 rounded-2xl bg-control px-3 py-4 outline-none transition-colors hover:bg-control-hover sm:pr-4"
    >
      <button
        type="button"
        aria-label={`Reorder "${title}"`}
        aria-describedby="task-reorder-instructions"
        aria-disabled={busy}
        title="Drag to reorder"
        onPointerDown={(event) => {
          if (busy || event.button !== 0) return;
          controls.start(event);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          if (!busy) onMove(id, event.key === "ArrowUp" ? -1 : 1);
        }}
        className={`flex h-8 shrink-0 touch-none items-center justify-center overflow-hidden rounded-lg text-muted/50 transition-[width,margin-left,margin-right,opacity,color] duration-300 ease-out motion-reduce:transition-none group-hover:-mx-[calc(20px/3)] group-hover:w-5 group-hover:opacity-100 focus-visible:-mx-[calc(20px/3)] focus-visible:w-5 focus-visible:opacity-100 hover:text-foreground focus-visible:outline-2 focus-visible:outline-muted aria-disabled:cursor-wait ${dragging ? "-mx-[calc(20px/3)] w-5 opacity-100" : "ml-0 -mr-3 w-0 opacity-0"}`}
        style={{ cursor: busy ? "wait" : "grab" }}
      >
        <GripVertical size={16} aria-hidden="true" className="shrink-0" />
      </button>
      {children}
    </Reorder.Item>
  );
}
