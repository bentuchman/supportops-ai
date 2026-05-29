export { ticketToolDefinitions, handleTicketTool } from "./ticket-tools.js";
export { kbToolDefinitions, handleKBTool } from "./kb-tools.js";
export { analyticsToolDefinitions, handleAnalyticsTool } from "./analytics-tools.js";
export { agentToolDefinitions, handleAgentTool } from "./agent-tools.js";

import { ticketToolDefinitions } from "./ticket-tools.js";
import { kbToolDefinitions } from "./kb-tools.js";
import { analyticsToolDefinitions } from "./analytics-tools.js";
import { agentToolDefinitions } from "./agent-tools.js";

export const ALL_TOOLS = [
  ...ticketToolDefinitions,
  ...kbToolDefinitions,
  ...analyticsToolDefinitions,
  ...agentToolDefinitions,
];
