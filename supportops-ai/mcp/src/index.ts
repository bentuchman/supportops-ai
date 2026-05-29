#!/usr/bin/env node
/**
 * SupportOps AI — MCP Server
 *
 * Exposes ticket, KB, analytics, and agent tools to Claude Desktop
 * (or any MCP-compatible client) via the stdio transport.
 *
 * Usage:
 *   npm run build && node dist/index.js
 *   -- or --
 *   npm run dev  (tsx, no build needed)
 *
 * Claude Desktop config (~/.claude/claude_desktop_config.json):
 * {
 *   "mcpServers": {
 *     "supportops": {
 *       "command": "node",
 *       "args": ["/path/to/supportops-ai/mcp/dist/index.js"],
 *       "env": {
 *         "SUPABASE_URL": "https://xxxx.supabase.co",
 *         "SUPABASE_SERVICE_ROLE_KEY": "eyJ...",
 *         "SUPPORTOPS_API_URL": "http://localhost:3000"
 *       }
 *     }
 *   }
 * }
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { TOOL_DEFINITIONS, dispatch } from "./registry.js";
import { getIntegrationStatuses } from "./integrations/index.js";

// ─── Server setup ─────────────────────────────────────────────────────────────

const server = new Server(
  {
    name: "supportops-ai",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// ─── List tools ───────────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOL_DEFINITIONS };
});

// ─── Call tool ────────────────────────────────────────────────────────────────

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  return dispatch(name, (args ?? {}) as Record<string, unknown>);
});

// ─── Startup ──────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Log to stderr so it doesn't pollute the MCP stdio channel
  const toolCount = TOOL_DEFINITIONS.length;
  const integrations = await getIntegrationStatuses();

  process.stderr.write(
    `[SupportOps MCP] Started\n` +
    `  Tools registered:  ${toolCount} (${toolCount - 3} tools + 3 skills)\n` +
    `  Supabase:          ${process.env.SUPABASE_URL ? "configured" : "not configured"}\n` +
    `  Next.js API:       ${process.env.SUPPORTOPS_API_URL ?? "http://localhost:3000"}\n` +
    `  Integrations:      ${integrations.map((i) => `${i.name}(${i.healthy ? "✓" : "stub"})`).join(", ")}\n`
  );
}

main().catch((err) => {
  process.stderr.write(`[SupportOps MCP] Fatal error: ${err}\n`);
  process.exit(1);
});
