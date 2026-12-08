"use client";

import { ExternalLink } from "lucide-react";

const URL_REGEX = /(https?:\/\/[^\s]+)/g;

function shortLabel(url: string) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function LinkifiedText({ text }: { text: string }) {
  const parts = text.split(URL_REGEX);
  return (
    <span className="inline">
      {parts.map((part, i) => {
        if (!part) return null;
        if (i % 2 === 1) {
          const host = shortLabel(part);
          return (
            <a
              key={i}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={part}
              className="inline-flex items-baseline gap-0.5 text-sky-600 underline decoration-sky-600/30 underline-offset-2 transition hover:decoration-sky-600 dark:text-sky-400 dark:decoration-sky-400/30 dark:hover:decoration-sky-400"
            >
              <span>{host}</span>
              <ExternalLink size={11} aria-hidden="true" className="translate-y-[1px] opacity-70" />
            </a>
          );
        }
        return (
          <span key={i} className="whitespace-pre-wrap">{part}</span>
        );
      })}
    </span>
  );
}
