import Link from "next/link";

export default function SignupSuccessPage() {
  return (
    <div className="tick-panel rounded-[2rem] border border-outline p-8 text-center shadow-panel">
      <h1 className="font-brand text-4xl capitalize leading-tight tracking-tight">
        You&apos;re <span className="italic">in</span>.
      </h1>

      <p className="mt-3 text-sm text-muted">Your account is ready.</p>

      <Link
        href="/app/todo"
        className="mt-8 inline-flex w-full items-center justify-center rounded-2xl bg-foreground px-5 py-3 text-sm font-medium text-background shadow-panel transition hover:opacity-90"
      >
        Open Tick
      </Link>
    </div>
  );
}
