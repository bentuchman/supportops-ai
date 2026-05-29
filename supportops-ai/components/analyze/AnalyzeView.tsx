"use client";

import { useState } from "react";
import {
  Wand2, Loader2, AlertTriangle, CheckCircle2,
  ClipboardPaste, RotateCcw, MessageSquareText,
  Tag, BarChart2, Heart, ShieldAlert, Reply, Copy, Check,
} from "lucide-react";
import { TicketAnalysis } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXAMPLE_TICKET = `From: Sarah Chen <sarah.chen@acmecorp.com>
Subject: Critical: All exports failing — affecting 40+ users

Hi Support,

Since approximately 9am EST today, none of our users are able to export any data from the platform. We're getting a generic "Export failed" error with no further details.

This is blocking our entire data team — we have a board presentation tomorrow morning and need this working urgently.

We're on the Growth plan, company is Acme Corp. This started happening right after we noticed the status page showed a brief API disruption at 8:55am.

I've tried refreshing, logging out and back in, using different browsers (Chrome, Firefox), and exporting smaller date ranges. All fail with the same error.

Please treat this as critical. We need a resolution or at least an ETA within the hour.

Sarah Chen
Head of Data, Acme Corp`;

const priorityConfig: Record<string, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-white/[0.04] text-[#888] border-[#2a2a2a]" },
  normal: { label: "Normal", className: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  high: { label: "High", className: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  urgent: { label: "Urgent", className: "bg-red-500/10 text-red-400 border-red-500/20" },
};

const sentimentConfig: Record<string, { label: string; className: string }> = {
  positive: { label: "Positive", className: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  neutral: { label: "Neutral", className: "text-[#888] bg-white/[0.04] border-[#2a2a2a]" },
  negative: { label: "Negative", className: "text-red-400 bg-red-500/10 border-red-500/20" },
};

function ResultField({ icon: Icon, label, children, accent }: {
  icon: React.ElementType; label: string; children: React.ReactNode; accent?: string;
}) {
  return (
    <div className={cn("bg-[#111111] rounded-xl border border-[#2a2a2a] p-5", accent)}>
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-indigo-400 shrink-0" />
        <span className="text-xs font-semibold text-[#666] uppercase tracking-wide">{label}</span>
      </div>
      {children}
    </div>
  );
}

export default function AnalyzeView() {
  const [ticketText, setTicketText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TicketAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleAnalyze() {
    if (!ticketText.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticketText }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyResponse() {
    if (!result?.suggestedResponse) return;
    await navigator.clipboard.writeText(result.suggestedResponse);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  function handleReset() { setTicketText(""); setResult(null); setError(null); }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Analyze Ticket</h1>
          <p className="text-sm text-[#888] mt-0.5">Paste any support ticket — GPT-4o mini returns a full analysis instantly</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">
          <Wand2 className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-medium text-indigo-400">GPT-4o mini</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Input Panel */}
        <div className="space-y-4">
          <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e1e1e]">
              <div className="flex items-center gap-2 text-sm font-medium text-[#888]">
                <ClipboardPaste className="w-4 h-4 text-[#555]" />
                Support Ticket
              </div>
              <button onClick={() => setTicketText(EXAMPLE_TICKET)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
                Load example
              </button>
            </div>
            <textarea
              value={ticketText}
              onChange={(e) => setTicketText(e.target.value)}
              placeholder="Paste the full support ticket here — email body, chat transcript, or form submission…"
              className="w-full h-72 px-4 py-3.5 text-sm text-[#cccccc] placeholder:text-[#444] focus:outline-none resize-none leading-relaxed bg-transparent"
            />
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#1e1e1e]">
              <span className="text-xs text-[#555]">
                {ticketText.length > 0 ? `${ticketText.length} characters` : "No ticket pasted yet"}
              </span>
              {ticketText.length > 0 && (
                <button onClick={handleReset} className="flex items-center gap-1.5 text-xs text-[#555] hover:text-[#888] transition-colors">
                  <RotateCcw className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
          </div>

          <button onClick={handleAnalyze} disabled={loading || ticketText.trim().length < 10}
            className="w-full flex items-center justify-center gap-2.5 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Analyzing…</> : <><Wand2 className="w-4 h-4" />Analyze Ticket</>}
          </button>

          {error && (
            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3.5">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {!result && !loading && (
            <div className="bg-[#0d0d0d] rounded-xl border border-[#1e1e1e] px-5 py-4">
              <p className="text-xs font-semibold text-[#555] uppercase tracking-wide mb-3">How it works</p>
              <ol className="space-y-2">
                {["Paste any support ticket — email, chat, or form", "GPT-4o mini classifies, scores, and drafts a response", "Review the analysis and copy the suggested reply"].map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-[#888]">
                    <span className="w-5 h-5 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="space-y-4">
          {loading && (
            <div className="space-y-4 animate-pulse">
              {/* Status indicator */}
              <div className="bg-[#111111] rounded-xl border border-indigo-500/20 px-5 py-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0">
                  <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#888]">Analyzing ticket…</p>
                  <p className="text-xs text-[#555]">GPT-4o mini is classifying and drafting a response</p>
                </div>
              </div>
              {/* Summary skeleton */}
              <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
                <div className="flex items-center gap-2 mb-3"><div className="w-4 h-4 bg-[#1a1a1a] rounded" /><div className="h-2.5 w-16 bg-[#1a1a1a] rounded" /></div>
                <div className="space-y-2"><div className="h-3 bg-[#1a1a1a] rounded w-full" /><div className="h-3 bg-[#1a1a1a] rounded w-5/6" /><div className="h-3 bg-[#1a1a1a] rounded w-4/5" /></div>
              </div>
              {/* Classification row skeleton */}
              <div className="grid grid-cols-3 gap-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
                    <div className="flex items-center gap-2 mb-3"><div className="w-4 h-4 bg-[#1a1a1a] rounded" /><div className="h-2.5 w-14 bg-[#1a1a1a] rounded" /></div>
                    <div className="h-6 w-20 bg-[#1a1a1a] rounded-full" />
                  </div>
                ))}
              </div>
              {/* Escalation skeleton */}
              <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
                <div className="flex items-center gap-2 mb-3"><div className="w-4 h-4 bg-[#1a1a1a] rounded" /><div className="h-2.5 w-36 bg-[#1a1a1a] rounded" /></div>
                <div className="flex gap-3"><div className="w-4 h-4 bg-[#1a1a1a] rounded shrink-0 mt-0.5" /><div className="flex-1 space-y-2"><div className="h-3 bg-[#1a1a1a] rounded w-2/3" /><div className="h-2.5 bg-[#1a1a1a] rounded w-full" /><div className="h-2.5 bg-[#1a1a1a] rounded w-4/5" /></div></div>
              </div>
              {/* Response skeleton */}
              <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
                <div className="flex items-center gap-2 mb-3"><div className="w-4 h-4 bg-[#1a1a1a] rounded" /><div className="h-2.5 w-32 bg-[#1a1a1a] rounded" /></div>
                <div className="bg-[#0d0d0d] rounded-lg p-3.5 space-y-2">
                  {[...Array(5)].map((_, i) => <div key={i} className={`h-2.5 bg-[#1a1a1a] rounded ${i === 4 ? "w-2/3" : "w-full"}`} />)}
                </div>
              </div>
            </div>
          )}

          {result && (
            <>
              <ResultField icon={MessageSquareText} label="Summary">
                <p className="text-sm text-[#cccccc] leading-relaxed">{result.summary}</p>
              </ResultField>

              <div className="grid grid-cols-3 gap-3">
                <ResultField icon={Tag} label="Category">
                  <p className="text-sm font-semibold text-[#ededed] leading-tight">{result.category}</p>
                </ResultField>
                <ResultField icon={BarChart2} label="Priority">
                  <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border",
                    priorityConfig[result.priority]?.className ?? "bg-white/[0.04] text-[#888] border-[#2a2a2a]")}>
                    {priorityConfig[result.priority]?.label ?? result.priority}
                  </span>
                </ResultField>
                <ResultField icon={Heart} label="Sentiment">
                  <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border",
                    sentimentConfig[result.sentiment]?.className ?? "bg-white/[0.04] text-[#888] border-[#2a2a2a]")}>
                    {sentimentConfig[result.sentiment]?.label ?? result.sentiment}
                  </span>
                </ResultField>
              </div>

              <ResultField icon={ShieldAlert} label="Escalation Recommendation"
                accent={result.escalation.shouldEscalate ? "border-amber-500/30 bg-amber-500/[0.04]" : ""}>
                <div className="flex items-start gap-3">
                  {result.escalation.shouldEscalate
                    ? <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    : <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                  <div>
                    <p className={cn("text-sm font-semibold mb-1", result.escalation.shouldEscalate ? "text-amber-400" : "text-emerald-400")}>
                      {result.escalation.shouldEscalate ? `Escalate to ${result.escalation.escalateTo}` : "No escalation needed"}
                    </p>
                    <p className="text-sm text-[#888] leading-relaxed">{result.escalation.reason}</p>
                  </div>
                </div>
              </ResultField>

              <ResultField icon={Reply} label="Suggested Response">
                <div className="bg-[#0d0d0d] rounded-lg px-4 py-3.5 mb-3 text-sm text-[#aaa] leading-relaxed whitespace-pre-wrap">
                  {result.suggestedResponse}
                </div>
                <button onClick={handleCopyResponse} className="flex items-center gap-2 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors">
                  {copied ? <><Check className="w-3.5 h-3.5" />Copied to clipboard</> : <><Copy className="w-3.5 h-3.5" />Copy response</>}
                </button>
              </ResultField>

              <button onClick={handleReset} className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-[#666] bg-white/[0.04] border border-[#2a2a2a] rounded-xl hover:bg-white/[0.06] transition-colors">
                <RotateCcw className="w-3.5 h-3.5" /> Analyze another ticket
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
