"use client";

import { useState, type RefObject } from "react";
import { Modal } from "./Modal";
import { ScrollArea } from "./ScrollArea";
import { AppearanceSettings } from "./settings/AppearanceSettings";
import { McpSettings } from "./settings/McpSettings";
import { TaskSettings } from "./settings/TaskSettings";

export function SettingsDialog({ dialogRef, projectRoot }: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  projectRoot: string;
}) {
  const sections = [
    { id: "appearance", label: "Appearance", panel: <AppearanceSettings /> },
    { id: "tasks", label: "Tasks", panel: <TaskSettings /> },
    { id: "mcp", label: "MCP Server", panel: <McpSettings projectRoot={projectRoot} /> },
  ];
  const [activeSection, setActiveSection] = useState(sections[0].id);

  return (
    <Modal dialogRef={dialogRef} title="Settings">
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <aside className="flex shrink-0 flex-col gap-4 border-b border-outline bg-background p-5 sm:w-52 sm:border-r sm:border-b-0">
          <nav aria-label="Settings sections" className="flex gap-1 sm:flex-col">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                aria-pressed={activeSection === section.id}
                aria-controls="settings-panel"
                onClick={() => setActiveSection(section.id)}
                className={`rounded-xl px-3 py-2 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-muted ${activeSection === section.id ? "bg-control text-foreground shadow-sm" : "text-muted hover:bg-control hover:text-foreground"}`}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </aside>
        <ScrollArea id="settings-panel" className="relative min-h-0 min-w-0 flex-1">
          <div
            aria-hidden="true"
            className="pointer-events-none sticky top-0 z-10 h-14 border-b border-outline/40 bg-surface/55 backdrop-blur-xl [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
          />
          <div className={`-mt-14 px-6 pt-20 pb-6 ${activeSection === "tasks" ? "flex min-h-full flex-col" : ""}`}>
            {sections.find((section) => section.id === activeSection)?.panel}
          </div>
        </ScrollArea>
      </div>
    </Modal>
  );
}
