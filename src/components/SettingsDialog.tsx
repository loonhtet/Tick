"use client";

import { useState, type RefObject } from "react";
import { Modal } from "./Modal";
import { ScrollArea } from "./ScrollArea";
import { AppearanceSettings } from "./settings/AppearanceSettings";
import { McpSettings } from "./settings/McpSettings";
import { TaskSettings } from "./settings/TaskSettings";
import { AccountSettings } from "./settings/AccountSettings";

export function SettingsDialog({ dialogRef, projectRoot }: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  projectRoot: string;
}) {
  const sections = [
    { id: "appearance", label: "Appearance", panel: <AppearanceSettings /> },
    { id: "tasks", label: "Tasks", panel: <TaskSettings /> },
    { id: "mcp", label: "MCP", panel: <McpSettings projectRoot={projectRoot} /> },
    { id: "account", label: "Account", panel: <AccountSettings /> },
  ];
  const [activeSection, setActiveSection] = useState(sections[0].id);

  return (
    <Modal dialogRef={dialogRef} title="Settings">
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        {/* Mobile header: title + horizontally scrollable pill nav */}
        <div className="sm:hidden">
          <div className="flex items-center px-5 pt-5 pb-3">
            <h2 className="text-lg font-semibold">Settings</h2>
          </div>
          <nav
            aria-label="Settings sections"
            className="flex gap-1 overflow-x-auto whitespace-nowrap border-b border-outline px-4 pb-3 tick-scroll-hidden"
          >
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                aria-pressed={activeSection === section.id}
                aria-controls="settings-panel"
                onClick={() => setActiveSection(section.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-muted ${activeSection === section.id ? "bg-control text-foreground shadow-sm" : "text-muted hover:bg-control hover:text-foreground"}`}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Desktop sidebar */}
        <aside className="hidden shrink-0 flex-col gap-4 border-r border-outline bg-background p-5 sm:flex sm:w-52">
          <nav aria-label="Settings sections" className="flex flex-col gap-1">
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
            className="pointer-events-none sticky top-0 z-10 hidden h-14 border-b border-outline/40 bg-surface/55 backdrop-blur-xl [mask-image:linear-gradient(to_bottom,black_70%,transparent)] sm:block"
          />
          <div className={`px-6 pt-6 pb-6 sm:-mt-14 sm:pt-20 ${activeSection === "tasks" ? "flex min-h-full flex-col" : ""}`}>
            {sections.find((section) => section.id === activeSection)?.panel}
          </div>
        </ScrollArea>
      </div>
    </Modal>
  );
}
