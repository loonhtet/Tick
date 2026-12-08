"use server";

import { redirect } from "next/navigation";
import { auth } from "./server";
import { loginSchema, signupSchema } from "./validation";
import { ensureUserProfile } from "../user-profile";

type AuthState = { error: string } | null;

export async function loginAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    const { data, error } = await auth.signIn.email(parsed.data);
    if (error || !data?.user) return { error: "Email or password is incorrect." };
    await ensureUserProfile(data.user.id);
  } catch {
    return { error: "Could not log in. Please try again." };
  }
  redirect("/app/todo");
}

export async function signupAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, dob } = parsed.data;
  try {
    const { data, error } = await auth.signUp.email({ name, email, password });
    if (error || !data?.user) return { error: error?.message || "Could not create your account." };
    await ensureUserProfile(data.user.id, dob);
  } catch {
    return { error: "Could not finish creating your account. Try logging in, or try again." };
  }
  redirect("/signup/success");
}

export async function signOutAction(): Promise<AuthState> {
  try {
    const { error } = await auth.signOut();
    if (error) return { error: "Could not log out. Please try again." };
  } catch {
    return { error: "Could not log out. Please try again." };
  }
  redirect("/login");
}
