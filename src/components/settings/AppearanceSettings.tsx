"use client";

import { useSyncExternalStore, type ReactNode } from "react";

function subscribeTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("tick-theme-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("tick-theme-change", onChange);
  };
}

function getTheme() {
  const value = document.documentElement.dataset.appearance;
  return value === "light" || value === "dark" ? value : "system";
}

type BackgroundId =
  | "none"
  | "aura-pastel"
  | "aura-sunset"
  | "aura-ocean"
  | "aura-lavender"
  | "aura-mint"
  | "aura-nebula"
  | "aura-peach"
  | "aura-grid"
  | "aura-aurora";

const VALID_BACKGROUNDS: BackgroundId[] = [
  "none",
  "aura-pastel",
  "aura-sunset",
  "aura-ocean",
  "aura-lavender",
  "aura-mint",
  "aura-nebula",
  "aura-peach",
  "aura-grid",
  "aura-aurora",
];

function getBackground(): BackgroundId {
  const value = document.documentElement.dataset.background as BackgroundId | undefined;
  return value && VALID_BACKGROUNDS.includes(value) ? value : "none";
}

const AURAS: { id: BackgroundId; label: string; preview: string }[] = [
  {
    id: "aura-pastel",
    label: "Pastel",
    preview:
      "radial-gradient(60% 50% at 18% 20%, #c7b7ff 0%, transparent 60%), radial-gradient(55% 45% at 85% 18%, #ffd1a8 0%, transparent 65%), radial-gradient(70% 60% at 70% 90%, #b7d8ff 0%, transparent 65%), radial-gradient(45% 40% at 20% 85%, #ffb7d0 0%, transparent 60%), #f3f3f1",
  },
  {
    id: "aura-sunset",
    label: "Sunset",
    preview:
      "linear-gradient(180deg, transparent 0%, #ffe3b0 55%, #ffb287 75%, #ff8ea8 90%, #a96ed4 100%), #f3f3f1",
  },
  {
    id: "aura-ocean",
    label: "Ocean",
    preview:
      "conic-gradient(from 210deg at 65% 35%, #a8e0ff 0deg, #9bd8d8 90deg, transparent 190deg, #b4c2ff 290deg, #a8e0ff 360deg), radial-gradient(80% 60% at 20% 90%, #7ecfa4 0%, transparent 70%), #f3f3f1",
  },
  {
    id: "aura-lavender",
    label: "Lavender",
    preview:
      "radial-gradient(40% 100% at 50% 50%, #d4b8ff 0%, transparent 70%), linear-gradient(180deg, #e8c4ff 0%, transparent 50%, #b8a0f0 100%), #f3f3f1",
  },
  {
    id: "aura-mint",
    label: "Mint",
    preview:
      "radial-gradient(15% 15% at 12% 18%, #b8f0d0 0%, transparent 70%), radial-gradient(12% 12% at 88% 22%, #d0f4b8 0%, transparent 70%), radial-gradient(14% 14% at 30% 65%, #a8e8c4 0%, transparent 70%), radial-gradient(10% 10% at 72% 55%, #c4ecc0 0%, transparent 70%), radial-gradient(18% 18% at 55% 90%, #b8f0d0 0%, transparent 70%), radial-gradient(11% 11% at 15% 88%, #c4ecc0 0%, transparent 70%), #f3f3f1",
  },
  {
    id: "aura-nebula",
    label: "Nebula",
    preview:
      "linear-gradient(115deg, transparent 20%, #a088e8 35%, #e8a4d4 50%, #6490e8 65%, transparent 80%), radial-gradient(60% 40% at 50% 50%, #b088ff 0%, transparent 80%), #f3f3f1",
  },
  {
    id: "aura-peach",
    label: "Peach",
    preview:
      "radial-gradient(130% 80% at 50% -20%, #ffd4b8 0%, #ffbc98 25%, transparent 60%), #f3f3f1",
  },
  {
    id: "aura-grid",
    label: "Grid",
    preview:
      "repeating-linear-gradient(45deg, #c7b7ff66 0px, #c7b7ff66 2px, transparent 2px, transparent 16px), repeating-linear-gradient(-45deg, #b7d8ff66 0px, #b7d8ff66 2px, transparent 2px, transparent 16px), radial-gradient(80% 60% at 50% 50%, #ffd1a8 0%, transparent 70%), #f3f3f1",
  },
  {
    id: "aura-aurora",
    label: "Aurora",
    preview:
      "radial-gradient(100% 20% at 50% 25%, #6ee7b7 0%, transparent 75%), radial-gradient(100% 18% at 50% 45%, #60a5fa 0%, transparent 70%), radial-gradient(100% 22% at 50% 70%, #a78bfa 0%, transparent 75%), radial-gradient(100% 18% at 50% 90%, #f472b6 0%, transparent 70%), #f3f3f1",
  },
];

export function AppearanceSettings() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "system");
  const background = useSyncExternalStore(subscribeTheme, getBackground, () => "none");

  function changeTheme(value: string) {
    document.documentElement.setAttribute("data-appearance", value);
    try { localStorage.setItem("tick-theme", value); } catch { /* Theme still applies for this visit. */ }
    document.documentElement.setAttribute("data-theme", value === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      : value);
    window.dispatchEvent(new Event("tick-theme-change"));
  }

  function changeBackground(value: BackgroundId) {
    document.documentElement.setAttribute("data-background", value);
    try { localStorage.setItem("tick-background", value); } catch { /* applies for this visit */ }
    window.dispatchEvent(new Event("tick-theme-change"));
  }

  return (
    <section aria-labelledby="appearance-title" className="space-y-8">
      <h3 id="appearance-title" className="text-lg font-semibold tracking-tight">Appearance</h3>

      <fieldset>
        <legend className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Theme</legend>
        <div className="grid grid-cols-3 gap-3">
          {(["system", "light", "dark"] as const).map((option) => (
            <label
              key={option}
              className={`min-w-0 cursor-pointer rounded-2xl border p-2.5 transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-muted ${theme === option ? "border-foreground/40 bg-control shadow-sm" : "border-outline hover:border-outline-strong hover:bg-control/50"}`}
            >
              <div aria-hidden="true" className="mb-3 flex h-20 overflow-hidden rounded-lg border border-black/10">
                {(option === "system" ? ["light", "dark"] : [option]).map((mode) => (
                  <div key={mode} className={`flex min-w-0 flex-1 gap-1.5 p-2 ${mode === "light" ? "bg-[#e6e6e4]" : "bg-[#111111]"}`}>
                    <div className={`w-2 shrink-0 rounded-sm ${mode === "light" ? "bg-[#d0d0cb]" : "bg-[#41413c]"}`} />
                    <div className={`flex min-w-0 flex-1 flex-col gap-1.5 rounded-md p-1.5 ${mode === "light" ? "bg-[#f3f3f1]" : "bg-[#191919]"}`}>
                      <div className={`h-1.5 w-2/3 rounded-full ${mode === "light" ? "bg-[#d0d0cb]" : "bg-[#41413c]"}`} />
                      <div className={`h-4 rounded-sm ${mode === "light" ? "bg-[#fcfcfa]" : "bg-[#222221]"}`} />
                      <div className={`h-4 rounded-sm ${mode === "light" ? "bg-[#fcfcfa]" : "bg-[#222221]"}`} />
                    </div>
                  </div>
                ))}
              </div>
              <span className="flex items-center justify-between gap-1 text-xs font-medium sm:text-sm">
                {option === "system" ? "System" : option === "light" ? "Light" : "Dark"}
                <input
                  type="radio"
                  name="theme"
                  value={option}
                  checked={theme === option}
                  onChange={() => changeTheme(option)}
                  className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-foreground"
                />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset style={{ minInlineSize: 0 }} className="min-w-0">
        <legend className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Background</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <BackgroundTile
            id="none"
            label="None"
            preview="var(--background)"
            selected={background === "none"}
            onSelect={changeBackground}
          />
        </div>

        <div className="mt-6 mb-3">
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted">Aura</h4>
        </div>
        <HorizontalScroll>
          {AURAS.map((option) => (
            <div key={option.id} className="w-44 shrink-0">
              <BackgroundTile
                id={option.id}
                label={option.label}
                preview={option.preview}
                selected={background === option.id}
                onSelect={changeBackground}
              />
            </div>
          ))}
        </HorizontalScroll>
      </fieldset>
    </section>
  );
}

function HorizontalScroll({ children }: { children: ReactNode }) {
  return (
    <div className="tick-scroll-hidden relative w-full overflow-x-auto overflow-y-hidden">
      <div className="flex gap-3 py-2 pr-1">{children}</div>
    </div>
  );
}

function BackgroundTile({
  id,
  label,
  preview,
  selected,
  onSelect,
}: {
  id: BackgroundId;
  label: string;
  preview: string;
  selected: boolean;
  onSelect: (id: BackgroundId) => void;
}) {
  return (
    <label
      className={`block min-w-0 cursor-pointer rounded-2xl border p-2.5 transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-muted ${selected ? "border-foreground/40 bg-control shadow-sm" : "border-outline hover:border-outline-strong hover:bg-control/50"}`}
    >
      <div
        aria-hidden="true"
        className="mb-3 h-20 overflow-hidden rounded-lg border border-black/10"
        style={{ background: preview }}
      />
      <span className="flex items-center justify-between gap-1 text-xs font-medium sm:text-sm">
        {label}
        <input
          type="radio"
          name="background"
          value={id}
          checked={selected}
          onChange={() => onSelect(id)}
          className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-foreground"
        />
      </span>
    </label>
  );
}
