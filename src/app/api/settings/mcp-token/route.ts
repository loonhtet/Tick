import { getCurrentUser, unauthorized } from "@/lib/auth/server";
import { createMcpToken } from "@/lib/mcp-token";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  try {
    return Response.json({ token: await createMcpToken(user.id) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not create an MCP token." }, { status: 500 });
  }
}
