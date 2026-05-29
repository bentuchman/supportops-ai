/** Format a value as an MCP text content block. */
export function text(value: unknown): { content: Array<{ type: "text"; text: string }> } {
  const str =
    typeof value === "string"
      ? value
      : JSON.stringify(value, null, 2);
  return { content: [{ type: "text" as const, text: str }] };
}

export function error(message: string): { content: Array<{ type: "text"; text: string }> } {
  return text(`Error: ${message}`);
}
