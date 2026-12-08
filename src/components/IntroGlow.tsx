"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

type Phase = "morning" | "afternoon" | "evening" | "night";

function getPhase(): Phase {
  if (typeof window !== "undefined") {
    const override = new URLSearchParams(window.location.search).get("phase");
    if (override === "morning" || override === "afternoon" || override === "evening" || override === "night") {
      return override;
    }
  }
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

export function IntroGlow() {
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<Phase | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setPhase(getPhase());
    const timeout = setTimeout(() => setVisible(false), 2000);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ phase: Phase }>).detail;
      if (!detail?.phase) return;
      setPhase(detail.phase);
      setVisible(true);
      setReplayKey((k) => k + 1);
    };
    window.addEventListener("tick-replay-intro", handler);
    return () => window.removeEventListener("tick-replay-intro", handler);
  }, []);

  useEffect(() => {
    if (!visible || replayKey === 0) return;
    const timeout = setTimeout(() => setVisible(false), 2000);
    return () => clearTimeout(timeout);
  }, [replayKey, visible]);

  if (reduceMotion || !phase) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`intro-${phase}-${replayKey}`}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
        >
          {phase === "morning" && <MorningSunrise />}
          {phase === "afternoon" && <AfternoonLight />}
          {phase === "evening" && <EveningSunset />}
          {phase === "night" && <NightSky />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MorningSunrise() {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.38 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.3, ease: "easeOut" }}
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(170deg, rgba(130, 200, 225, 0.28) 0%, rgba(165, 190, 230, 0.16) 45%, transparent 80%)",
          filter: "blur(16px)",
        }}
      />
      <motion.div
        initial={{ opacity: 0, x: "-40%" }}
        animate={{ opacity: 0.3, x: "40%" }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="absolute inset-y-0 w-[70%]"
        style={{
          background:
            "linear-gradient(100deg, transparent 0%, rgba(190, 225, 240, 0.22) 50%, transparent 100%)",
          filter: "blur(28px)",
        }}
      />
    </>
  );
}

function AfternoonLight() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 0.4, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.3, ease: "easeOut" }}
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(85% 75% at 100% -10%, rgba(255, 235, 185, 0.7) 0%, rgba(255, 215, 150, 0.35) 30%, rgba(255, 220, 170, 0.14) 55%, transparent 82%)",
        filter: "blur(14px)",
      }}
    />
  );
}

function EveningSunset() {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.3, ease: "easeOut" }}
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(40, 30, 90, 0.35) 0%, rgba(80, 50, 130, 0.28) 45%, rgba(180, 90, 150, 0.2) 80%, rgba(230, 140, 110, 0.18) 100%)",
          filter: "blur(10px)",
        }}
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.4, ease: "easeOut", delay: 0.1 }}
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 45% at 50% 110%, rgba(255, 170, 120, 0.32) 0%, rgba(220, 110, 160, 0.18) 45%, transparent 80%)",
          filter: "blur(16px)",
        }}
      />
      {[...Array(14)].map((_, i) => {
        const left = (i * 37) % 95 + 2;
        const size = i % 3 === 0 ? 3 : 2;
        const hue = i % 2 === 0 ? "255, 190, 120" : "255, 150, 180";
        return (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: [0, 0.9, 0.6], y: -80 }}
            transition={{
              duration: 1.9,
              delay: 0.2 + i * 0.07,
              ease: "easeOut",
            }}
            className="absolute rounded-full"
            style={{
              width: size,
              height: size,
              left: `${left}%`,
              bottom: `${(i * 13) % 35 + 8}%`,
              background: `rgba(${hue}, 0.95)`,
              boxShadow: `0 0 8px rgba(${hue}, 0.8), 0 0 14px rgba(${hue}, 0.4)`,
            }}
          />
        );
      })}
    </>
  );
}

function NightSky() {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.45 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 80% 15%, rgba(80, 100, 160, 0.35) 0%, rgba(40, 60, 110, 0.25) 40%, transparent 75%)",
        }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 0.85, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeOut", delay: 0.15 }}
        className="absolute right-[14%] top-[12%] h-16 w-16 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(240, 245, 255, 0.9) 0%, rgba(200, 215, 245, 0.55) 45%, transparent 75%)",
          filter: "blur(2px)",
        }}
      />
      {[...Array(16)].map((_, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.7] }}
          transition={{ duration: 1.3, delay: 0.2 + i * 0.05, ease: "easeOut" }}
          className="absolute rounded-full bg-white"
          style={{
            width: i % 5 === 0 ? 2.5 : 1.5,
            height: i % 5 === 0 ? 2.5 : 1.5,
            left: `${(i * 41) % 90 + 4}%`,
            top: `${(i * 29) % 55 + 4}%`,
            boxShadow: "0 0 5px rgba(255,255,255,0.7)",
          }}
        />
      ))}
    </>
  );
}
