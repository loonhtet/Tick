import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createTickMcpServer } from "./server";
import { getMcpUserId } from "../lib/mcp-token";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDir, "../..");

config({ path: path.join(projectRoot, ".env.local"), quiet: true });
config({ path: path.join(projectRoot, ".env"), quiet: true });

async function main() {
  const userId = await getMcpUserId(process.env.TICK_MCP_TOKEN);
  if (!userId) throw new Error("Set TICK_MCP_TOKEN to a token from Settings → MCP Server.");
  const server = createTickMcpServer(userId);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Tick MCP stdio server failed:", error);
  process.exit(1);
});
