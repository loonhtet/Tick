"use client";

import { useActionState } from "react";
import { signOutAction } from "@/lib/auth/actions";
import { Spinner } from "../Spinner";

export function AccountSettings() {
  const [state, action, pending] = useActionState(signOutAction, null);
  return (
    <section className="space-y-4">
      <header>
        <h3 className="text-lg font-semibold tracking-tight">Session</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Sign out of this device. You&apos;ll keep access to your tasks the
          next time you log in.
        </p>
      </header>
      <form action={action}>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-w-28 items-center justify-center gap-2 rounded-2xl border border-outline bg-control px-5 py-2.5 text-sm font-medium text-foreground shadow-sm transition hover:bg-control-hover disabled:opacity-60"
        >
          {pending ? <Spinner size={16} /> : "Log out"}
        </button>
        {state?.error && (
          <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
            {state.error}
          </p>
        )}
      </form>
    </section>
  );
}
