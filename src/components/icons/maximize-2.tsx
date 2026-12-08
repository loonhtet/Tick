// Adapted from lucide-animated (MIT): https://lucide-animated.com/r/maximize-2.json
"use client";

import type { Variants } from "motion/react";
import { motion, useAnimation } from "motion/react";
import type { HTMLAttributes } from "react";
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";

export interface Maximize2IconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface Maximize2IconProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
}

const TOP_RIGHT: Variants = {
  normal: { x: 0, y: 0 },
  animate: { x: [0, 2, 0], y: [0, -2, 0] },
};

const BOTTOM_LEFT: Variants = {
  normal: { x: 0, y: 0 },
  animate: { x: [0, -2, 0], y: [0, 2, 0] },
};

const Maximize2Icon = forwardRef<Maximize2IconHandle, Maximize2IconProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 28, ...props }, ref) => {
    const controls = useAnimation();
    const isControlledRef = useRef(false);

    useImperativeHandle(ref, () => {
      isControlledRef.current = true;
      return {
        startAnimation: () => controls.start("animate"),
        stopAnimation: () => controls.start("normal"),
      };
    });

    const handleMouseEnter = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseEnter?.(e);
        else controls.start("animate");
      },
      [controls, onMouseEnter]
    );

    const handleMouseLeave = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseLeave?.(e);
        else controls.start("normal");
      },
      [controls, onMouseLeave]
    );

    return (
      <div
        className={className}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        <svg
          fill="none"
          height={size}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          width={size}
          xmlns="http://www.w3.org/2000/svg"
        >
          <motion.g
            animate={controls}
            variants={TOP_RIGHT}
            transition={{ duration: 0.45, ease: "easeInOut" }}
          >
            <polyline points="15 3 21 3 21 9" />
          </motion.g>
          <motion.g
            animate={controls}
            variants={BOTTOM_LEFT}
            transition={{ duration: 0.45, ease: "easeInOut" }}
          >
            <polyline points="9 21 3 21 3 15" />
          </motion.g>
          <motion.g
            animate={controls}
            variants={TOP_RIGHT}
            transition={{ duration: 0.45, ease: "easeInOut" }}
          >
            <line x1="21" y1="3" x2="14" y2="10" />
          </motion.g>
          <motion.g
            animate={controls}
            variants={BOTTOM_LEFT}
            transition={{ duration: 0.45, ease: "easeInOut" }}
          >
            <line x1="3" y1="21" x2="10" y2="14" />
          </motion.g>
        </svg>
      </div>
    );
  }
);

Maximize2Icon.displayName = "Maximize2Icon";

export { Maximize2Icon };
