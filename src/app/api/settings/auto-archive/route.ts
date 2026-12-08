import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { NextResponse } from "next/server";
import { getAutoArchiveSettings, saveAutoArchiveSettings } from "@/lib/auto-archive";
import { autoArchiveSettingsUpdateSchema } from "@/lib/auto-archive-settings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    return NextResponse.json(await getAutoArchiveSettings(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Load auto-archive settings failed:", error);
    return NextResponse.json({ error: "Could not load auto-archive settings." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null);
  const parsed = autoArchiveSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose 6, 12, or 24 hours." }, { status: 400 });
  }
  try {
    return NextResponse.json(await saveAutoArchiveSettings(user.id, parsed.data));
  } catch (error) {
    console.error("Save auto-archive settings failed:", error);
    return NextResponse.json({ error: "Could not save auto-archive settings." }, { status: 500 });
  }
}
