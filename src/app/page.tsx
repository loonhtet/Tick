import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";

export default function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        aria-hidden
        className="landing-aura pointer-events-none fixed inset-0 -z-10"
      />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <Link href="/" className="leading-none">
          <Wordmark className="text-3xl" />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-muted transition hover:bg-control hover:text-foreground"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-full border border-outline bg-control px-4 py-2 font-medium shadow-sm transition hover:bg-control-hover"
          >
            Sign up
          </Link>
        </nav>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <h1 className="font-brand text-6xl capitalize leading-[1.05] tracking-tight sm:text-7xl md:text-8xl">
          Get things <span className="italic">done</span>.
        </h1>

        <div className="mt-10 flex justify-center">
          <Link
            href="/signup"
            className="inline-flex min-w-48 items-center justify-center rounded-2xl bg-foreground px-8 py-3 text-sm font-medium text-background shadow-panel transition hover:opacity-90"
          >
            Get started
          </Link>
        </div>
      </main>
    </div>
  );
}
