import { BaseIntegration } from "./base.js";
import { ZendeskIntegration } from "./zendesk.js";

export { BaseIntegration } from "./base.js";
export { ZendeskIntegration } from "./zendesk.js";

/**
 * IntegrationRegistry — discovers and manages all active integrations.
 *
 * To add a new integration:
 *   1. Create a class extending BaseIntegration (e.g. IntercomIntegration)
 *   2. Add it to REGISTRY below
 *   3. The MCP server will expose it automatically
 */
const REGISTRY: BaseIntegration[] = [
  new ZendeskIntegration(),
  // new IntercomIntegration(),
  // new SlackIntegration(),
];

export function getIntegrations(): BaseIntegration[] {
  return REGISTRY;
}

export function getIntegration(name: string): BaseIntegration | undefined {
  return REGISTRY.find((i) => i.name === name);
}

export async function getIntegrationStatuses() {
  return Promise.all(
    REGISTRY.map(async (integration) => {
      const health = await integration.healthCheck();
      return { ...integration.metadata(), ...health };
    })
  );
}
