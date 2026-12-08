"use client";

import type { HTMLAttributes, ReactNode } from "react";

export function ScrollArea({ children, className = "", ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={`tick-scroll overflow-y-auto overflow-x-hidden ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
