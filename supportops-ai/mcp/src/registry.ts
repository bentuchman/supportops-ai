/**
 * Central registry — assembles all tools and skills into the arrays
 * the MCP server uses for ListTools and CallTool handlers.
 */

import {
  ALL_TOOLS,
  handleTicketTool,
  handleKBTool,
  handleAnalyticsTool,
  handleAgentTool,
} from "./tools/index.js";

import {
  ALL_SKILLS,
  handleTriageSkill,
  handleKBGapSkill,
  handlePMBriefSkill,
} from "./skills/index.js";

export const TOOL_DEFINITIONS = [...ALL_TOOLS, ...ALL_SKILLS];

const TICKET_TOOL_NAMES = new Set([
  "search_tickets", "get_ticket", "store_ticket", "run_workflow",
]);
const KB_TOOL_NAMES = new Set([
  "search_kb", "list_kb_articles", "get_kb_article", "create_kb_article", "find_kb_gaps",
]);
const ANALYTICS_TOOL_NAMES = new Set([
  "get_analytics", "get_product_insights", "get_trending_issues", "generate_summary",
]);
const AGENT_TOOL_NAMES = new Set([
  "analyze_ticket", "check_escalation", "extract_feedback",
]);

export async function dispatch(
  name: string,
  args: Record<string, unknown>
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  if (TICKET_TOOL_NAMES.has(name))   return handleTicketTool(name, args);
  if (KB_TOOL_NAMES.has(name))       return handleKBTool(name, args);
  if (ANALYTICS_TOOL_NAMES.has(name)) return handleAnalyticsTool(name, args);
  if (AGENT_TOOL_NAMES.has(name))    return handleAgentTool(name, args);

  // Skills
  if (name === "triage_ticket")  return handleTriageSkill(args);
  if (name === "fill_kb_gap")    return handleKBGapSkill(args);
  if (name === "produce_pm_brief") return handlePMBriefSkill();

  return { content: [{ type: "text", text: `Unknown tool: ${name}` }] };
}
