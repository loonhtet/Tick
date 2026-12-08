import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const brandSerif = Instrument_Serif({
  variable: "--font-brand",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tick — Simple MCP-connected To-Do",
  description:
    "A minimal to-do web app backed by Neon Postgres with an MCP server for AI agents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${brandSerif.variable} h-full antialiased`}
    >
      <body className="min-h-dvh">
        <script dangerouslySetInnerHTML={{ __html: `
          (() => {
            const media = window.matchMedia('(prefers-color-scheme: dark)');
            const apply = () => {
              let theme = 'system';
              let background = 'none';
              try {
                theme = localStorage.getItem('tick-theme') || 'system';
                background = localStorage.getItem('tick-background') || 'none';
              } catch {}
              document.documentElement.dataset.appearance = theme;
              document.documentElement.dataset.theme = theme === 'light' || theme === 'dark'
                ? theme : media.matches ? 'dark' : 'light';
              document.documentElement.dataset.background = background;
            };
            apply();
            media.addEventListener('change', apply);
            window.addEventListener('storage', apply);
          })();
        ` }} />
        {children}
      </body>
    </html>
  );
}
