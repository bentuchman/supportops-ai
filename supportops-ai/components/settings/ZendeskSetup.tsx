"use client";

import { useState } from "react";
import {
  CheckCircle2, XCircle, Loader2, ExternalLink,
  Ticket, RefreshCw, AlertTriangle, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ConnectionStatus = "idle" | "testing" | "connected" | "failed";

interface ImportState {
  running: boolean;
  imported: number;
  skipped: number;
  failed: number;
  total: number;
  message: string;
  done: boolean;
}

const STEPS = [
  {
    step: "1",
    title: "Create a Zendesk API token",
    content: (
      <div className="space-y-2 text-sm text-[#aaaaaa] leading-relaxed">
        <p>In your Zendesk account go to:</p>
        <div className="font-mono text-xs bg-[#0d0d0d] border border-[#1e1e1e] rounded-lg px-3 py-2 text-[#888]">
          Admin Center → Apps & Integrations → APIs → Zendesk API → Add API token
        </div>
        <p>Copy the token — it is only shown once.</p>
      </div>
    ),
  },
  {
    step: "2",
    title: "Add credentials to .env.local",
    content: (
      <div className="space-y-2">
        <p className="text-sm text-[#aaaaaa]">
          Add these three lines to <code className="bg-[#1a1a1a] text-[#888] px-1 rounded text-xs">supportops-ai/.env.local</code>:
        </p>
        <pre className="text-xs bg-[#111111] border border-[#2a2a2a] text-emerald-400 rounded-xl px-4 py-3 overflow-x-auto">{`ZENDESK_SUBDOMAIN=yourcompany
ZENDESK_EMAIL=admin@yourcompany.com
ZENDESK_API_TOKEN=abc123...`}</pre>
        <p className="text-xs text-[#666666]">
          Replace <strong className="text-[#888]">yourcompany</strong> with your Zendesk subdomain.
        </p>
      </div>
    ),
  },
  {
    step: "3",
    title: "Restart the dev server",
    content: (
      <div className="space-y-2">
        <p className="text-sm text-[#aaaaaa]">
          Next.js only reads <code className="bg-[#1a1a1a] text-[#888] px-1 rounded text-xs">.env.local</code> at startup:
        </p>
        <div className="font-mono text-xs bg-[#111111] border border-[#2a2a2a] text-emerald-400 rounded-xl px-3 py-2">
          Ctrl+C → npm run dev
        </div>
        <p className="text-sm text-[#aaaaaa]">Then click <strong className="text-[#888]">Test Connection</strong> below.</p>
      </div>
    ),
  },
  {
    step: "4",
    title: "Set up real-time webhook (optional)",
    content: (
      <div className="space-y-2 text-sm text-[#aaaaaa] leading-relaxed">
        <p>To analyze new tickets the moment they arrive in Zendesk:</p>
        <ol className="space-y-1 list-decimal list-inside text-xs">
          <li>Admin → Settings → Integrations → Webhooks → Create webhook</li>
          <li>URL: <code className="bg-[#1a1a1a] text-[#888] px-1 rounded">https://your-domain.com/api/webhooks/zendesk</code></li>
          <li>Add header <code className="bg-[#1a1a1a] text-[#888] px-1 rounded">X-Zendesk-Webhook-Secret</code></li>
          <li>Create a Trigger that fires the webhook on ticket.created</li>
        </ol>
        <p className="text-xs text-amber-400 mt-2">
          For local dev: use <a href="https://ngrok.com" className="underline" target="_blank">ngrok</a> to expose localhost.
        </p>
      </div>
    ),
  },
];

export default function ZendeskSetup() {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [account, setAccount] = useState<{ name: string; ticketCount: number } | null>(null);
  const [connError, setConnError] = useState<string | null>(null);
  const [importState, setImportState] = useState<ImportState | null>(null);
  const [importLimit, setImportLimit] = useState(25);

  async function testConnection() {
    setStatus("testing");
    setConnError(null);
    try {
      const res = await fetch("/api/zendesk/status");
      const data = await res.json();
      if (data.healthy) {
        setStatus("connected");
        setAccount(data.account ?? null);
      } else {
        setStatus("failed");
        setConnError(data.error ?? data.message ?? "Connection failed");
      }
    } catch {
      setStatus("failed");
      setConnError("Could not reach /api/zendesk/status");
    }
  }

  async function runImport() {
    setImportState({ running: true, imported: 0, skipped: 0, failed: 0, total: 0, message: "Fetching tickets from Zendesk…", done: false });
    try {
      const res = await fetch("/api/zendesk/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: importLimit, analyze: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      setImportState({
        running: false,
        imported: data.imported ?? 0,
        skipped: data.skipped ?? 0,
        failed: data.failed ?? 0,
        total: data.total ?? 0,
        message: data.message ?? "",
        done: true,
      });
    } catch (err) {
      setImportState((prev) => ({
        ...prev!,
        running: false,
        done: true,
        message: err instanceof Error ? err.message : "Import failed",
      }));
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#ededed]">Zendesk Integration</h2>
          <p className="text-sm text-[#888888] mt-0.5">Import tickets automatically and run AI analysis on every one.</p>
        </div>
        <a href="https://developer.zendesk.com/api-reference" target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
          API docs <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Setup steps */}
      <div className="space-y-3">
        {STEPS.map(({ step, title, content }) => (
          <div key={step} className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-6 h-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center shrink-0">
                {step}
              </span>
              <h3 className="text-sm font-semibold text-[#ededed]">{title}</h3>
            </div>
            {content}
          </div>
        ))}
      </div>

      {/* Connection test */}
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
        <h3 className="text-sm font-semibold text-[#ededed] mb-3">Connection Status</h3>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={testConnection} disabled={status === "testing"}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-50 transition-colors">
            {status === "testing" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Test Connection
          </button>
          {status === "connected" && (
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-medium">
                Connected — {account?.name ?? "Zendesk"} · {account?.ticketCount?.toLocaleString()} tickets
              </span>
            </div>
          )}
          {status === "failed" && (
            <div className="flex items-center gap-2 text-red-400">
              <XCircle className="w-4 h-4" />
              <span className="text-sm">{connError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Import tickets */}
      {status === "connected" && (
        <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
          <div className="flex items-center gap-2 mb-1">
            <Ticket className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-[#ededed]">Import Tickets</h3>
          </div>
          <p className="text-xs text-[#555] mb-4">
            Fetch recent tickets from Zendesk, run AI analysis on each, and store results in Supabase.
          </p>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <label className="text-xs text-[#666] font-medium">Import last</label>
            <select value={importLimit} onChange={(e) => setImportLimit(Number(e.target.value))}
              className="text-sm border border-[#2a2a2a] rounded-lg px-2 py-1.5 bg-[#1a1a1a] text-[#aaa]">
              {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n} tickets</option>)}
            </select>
            <button onClick={runImport} disabled={importState?.running}
              className="flex items-center gap-2 px-4 py-1.5 text-sm font-semibold bg-[#222] border border-[#333] text-[#ededed] rounded-lg hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors">
              {importState?.running
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Importing…</>
                : <><Zap className="w-3.5 h-3.5 text-amber-400" />Run Import</>
              }
            </button>
          </div>
          {importState && (
            <div className={cn(
              "rounded-lg px-4 py-3 text-sm border",
              importState.done && importState.failed === 0
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : importState.done && importState.failed > 0
                ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                : "bg-blue-500/10 border-blue-500/20 text-blue-400"
            )}>
              {importState.running
                ? <div className="flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" />{importState.message}</div>
                : <div>
                    <p className="font-medium">{importState.message}</p>
                    {importState.done && (
                      <p className="text-xs mt-1 opacity-80">
                        {importState.imported} imported · {importState.skipped} already existed · {importState.failed} failed
                      </p>
                    )}
                  </div>
              }
            </div>
          )}
        </div>
      )}

      {/* Webhook info */}
      <div className="bg-amber-500/[0.06] border border-amber-500/20 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-300/80 leading-relaxed">
            <span className="font-semibold">Real-time webhook endpoint:</span>{" "}
            <code className="bg-amber-500/10 px-1 rounded">POST /api/webhooks/zendesk</code>
            <br />
            Payload must include <code className="bg-amber-500/10 px-1 rounded">ticket_id</code>. Set{" "}
            <code className="bg-amber-500/10 px-1 rounded">ZENDESK_WEBHOOK_SECRET</code> for verification.
          </div>
        </div>
      </div>
    </div>
  );
}
