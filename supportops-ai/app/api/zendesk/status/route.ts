import { NextResponse } from "next/server";
import { ZendeskClient } from "@/lib/adapters/zendesk";

export async function GET() {
  if (!ZendeskClient.isConfigured()) {
    return NextResponse.json({
      configured: false,
      message: "Set ZENDESK_SUBDOMAIN, ZENDESK_EMAIL, and ZENDESK_API_TOKEN in .env.local",
      requiredVars: ["ZENDESK_SUBDOMAIN", "ZENDESK_EMAIL", "ZENDESK_API_TOKEN"],
    });
  }

  const result = await ZendeskClient.healthCheck();
  return NextResponse.json({ configured: true, ...result });
}
