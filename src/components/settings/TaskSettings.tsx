"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AUTO_ARCHIVE_HOURS, DEFAULT_AUTO_ARCHIVE_SETTINGS, autoArchiveSettingsSchema, autoArchiveSettingsUpdateSchema, type AutoArchiveSettings } from "@/lib/auto-archive-settings";

export function TaskSettings() {
  const [settings, setSettings] = useState<AutoArchiveSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/settings/auto-archive", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Could not load auto-archive settings.");
        const data = autoArchiveSettingsSchema.parse(await response.json());
        setSettings(data);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load settings.");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || saving) return;
    const parsed = autoArchiveSettingsUpdateSchema.safeParse(settings);
    if (!parsed.success) {
      setError("Choose 6, 12, or 24 hours.");
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/settings/auto-archive", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) throw new Error("Could not save auto-archive settings.");
      const data = autoArchiveSettingsSchema.parse(await response.json());
      setSettings(data);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="tasks-settings-title" className="flex flex-1 flex-col gap-6">
      <h3 id="tasks-settings-title" className="text-lg font-semibold tracking-tight">Tasks</h3>
      <form onSubmit={save} className="flex flex-1 flex-col">
        <fieldset disabled={!settings || saving} className="space-y-6 disabled:opacity-50">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-outline bg-control p-4">
            <span id="auto-archive-label" className="text-sm font-medium">Auto-archive completed tasks</span>
            <button type="button" role="switch" aria-checked={settings?.enabled ?? true} aria-labelledby="auto-archive-label"
              onClick={() => {
              setSettings((current) => current && { ...current, enabled: !current.enabled });
              setSaved(false);
            }} className={`flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted ${settings?.enabled ?? true ? "bg-foreground" : "bg-outline-strong"}`}>
              <span aria-hidden="true" className={`h-4 w-4 rounded-full bg-surface shadow-sm transition-transform motion-reduce:transition-none ${settings?.enabled ?? true ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>
          {settings?.enabled && <fieldset>
            <legend className="mb-3 text-sm font-medium">Archive after</legend>
            <div className="grid grid-cols-3 gap-3">
              {AUTO_ARCHIVE_HOURS.map((hours) => (
                <label key={hours} className="cursor-pointer">
                  <input type="radio" name="auto-archive-hours" value={hours} checked={settings?.hours === hours}
                    onChange={() => {
                      setSettings((current) => current && { ...current, hours });
                      setSaved(false);
                    }} className="peer sr-only" />
                  <span className="flex h-12 items-center justify-center rounded-xl border border-outline text-sm text-muted transition peer-checked:border-foreground/40 peer-checked:bg-control peer-checked:font-medium peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-muted">{hours} hours</span>
                </label>
              ))}
            </div>
          </fieldset>}
        </fieldset>
        <div className="mt-auto space-y-3 pt-8 text-center">
          <div className="min-h-5">
            {!settings && !error && <p role="status" className="text-xs text-muted">Loading settings…</p>}
            {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            {saved && <p role="status" className="text-xs text-muted">Settings saved.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={!settings || saving} onClick={() => {
              setSettings({ ...DEFAULT_AUTO_ARCHIVE_SETTINGS });
              setError(null);
              setSaved(false);
            }} className="h-11 w-full rounded-xl px-4 text-sm text-muted transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-muted disabled:opacity-50">Revert to default</button>
            <button type="submit" disabled={!settings || saving} className="h-11 w-full rounded-xl bg-foreground px-4 text-sm font-medium text-surface transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muted disabled:cursor-wait disabled:opacity-50">{saving ? "Saving…" : "Save changes"}</button>
          </div>
        </div>
      </form>
    </section>
  );
}
