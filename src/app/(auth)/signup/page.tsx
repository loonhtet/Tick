"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signupAction } from "@/lib/auth/actions";
import { DateOfBirthField } from "@/components/DateOfBirthField";
import { Spinner } from "@/components/Spinner";

export default function SignupPage() {
  const [state, action, pending] = useActionState(signupAction, null);
  return (
    <div className="tick-panel rounded-[2rem] border border-outline p-8 shadow-panel">
      <h1 className="font-brand text-4xl capitalize leading-tight tracking-tight">
        Create account
      </h1>

      <form action={action} className="mt-8 space-y-4">
        <Field label="Name" type="text" name="name" autoComplete="name" required maxLength={100} />
        <DateOfBirthField name="dob" />
        <Field label="Email" type="email" name="email" autoComplete="email" required />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
        />

        {state?.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 py-3 text-sm font-medium text-background shadow-panel transition hover:opacity-90 disabled:opacity-80"
        >
          {pending ? <Spinner /> : "Sign up"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-muted">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-outline bg-control px-4 py-2.5 text-sm shadow-sm outline-none transition placeholder:text-muted focus:border-outline-strong focus:bg-control-hover"
      />
    </label>
  );
}
