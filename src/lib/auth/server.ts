import { createNeonAuth } from "@neon/auth/next/server";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ensureUserProfile } from "../user-profile";
import { getNeonAuthBaseUrl } from "./config";

export const auth = createNeonAuth({
  baseUrl: getNeonAuthBaseUrl(process.env.NEON_AUTH_BASE_URL),
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});

export const getCurrentUser = cache(async () => {
  // Defer prerendering before entering the SDK's cookie-error handling.
  await connection();
  const { data } = await auth.getSession();
  if (!data?.user) return null;
  await ensureUserProfile(data.user.id);
  return { id: data.user.id, name: data.user.name, email: data.user.email };
});

export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export function unauthorized() {
  return Response.json({ error: "Please log in to continue." }, { status: 401 });
}
