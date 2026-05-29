"use client";

import { useState } from "react";
import {
  ScanText,
  ShieldAlert,
  TrendingUp,
  BookOpen,
  Play,
  Loader2,
  ClipboardPaste,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  Sparkles,
  Bug,
  AlertCircle,
  Lightbulb,
} from "lucide-react";
import {
  TicketAnalysis,
  EscalationAgentOutput,
  ProductFeedbackAgentOutput,
  KBAgentOutput,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const EXAMPLE_TICKET = `From: Marcus Webb <marcus.webb@techcorp.io>
Subject: API rate limits hitting our production sync — urgent

Hi,

We've been getting hammered by 429 errors on your API since yesterday around 3pm UTC. Our automated sync job runs every 15 minutes and pulls ~200 records each time — we've been doing this for 6 months without issues.

Suddenly we're hitting "Rate limit exceeded" errors on about 40% of requests. We've tried spacing out the calls but it's still happening. Nothing changed on our end.

We're on the Business plan and this is blocking our real-time inventory sync. We have an important client demo in 18 hours that depends on this working.

Is there a way to temporarily increase our rate limit, or can you at least tell us what changed? We need this resolved ASAP.

Marcus Webb
CTO, TechCorp`;

type RunStatus = "idle" | "loading" | "success" | "error";

interface AgentRun<T> {
  status: RunStatus;
  data: T | null;
  error: string | null;
}

function idle<T>(): AgentRun<T> {
  return { status: "idle", data: null, error: null };
}

// ─── Badge configs ────────────────────────────────────────────────────────────

const priorityBadge: Record<string, string> = {
  low: "bg-gray-100 text-gray-600 border-gray-200",
  normal: "bg-blue-50 text-blue-700 border-blue-200",
  medium: "bg-blue-50 text-blue-700 border-blue-200",
  high: "bg-amber-50 text-amber-700 border-amber-200",
  urgent: "bg-red-50 text-red-700 border-red-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

const sentimentBadge: Record<string, string> = {
  positive: "bg-emerald-50 text-emerald-700 border-emerald-200",
  neutral: "bg-gray-100 text-gray-600 border-gray-200",
  negative: "bg-red-50 text-red-700 border-red-200",
};

const severityBadge: Record<string, string> = {
  low: "bg-gray-100 text-gray-600 border-gray-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};


function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border",
        className
      )}
    >
      {children}
    </span>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 last:mb-0">
      <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-1.5">
        {label}
      </p>
      {children}
    </div>
  );
}

// ─── Result card shell ────────────────────────────────────────────────────────

function ResultCard({
  title,
  icon: Icon,
  iconBg,
  iconColor,
  topBorderHex,
  status,
  error,
  children,
}: {
  title: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  topBorderHex: string;
  status: RunStatus;
  error: string | null;
  children: React.ReactNode;
}) {
  return (
    <div
      className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col"
      style={{ borderTop: `2px solid ${topBorderHex}` }}
    >
      {/* Header */}
      <div className="px-5 py-3.5 flex items-center gap-3 border-b border-gray-50">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", iconBg)}>
          <Icon className={cn("w-4 h-4", iconColor)} />
        </div>
        <h3 className="text-sm font-semibold text-gray-900 flex-1">{title}</h3>
        {status === "loading" && (
          <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Analyzing…
          </div>
        )}
        {status === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
        {status === "error" && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
      </div>

      {/* Body */}
      <div className="px-5 py-4 flex-1">
        {status === "idle" && (
          <div className="flex items-center justify-center py-10">
            <p className="text-xs text-gray-400">Waiting for ticket input</p>
          </div>
        )}
        {status === "loading" && (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-2.5 bg-gray-100 rounded-full w-3/4" />
            <div className="h-2.5 bg-gray-100 rounded-full w-full" />
            <div className="h-2.5 bg-gray-100 rounded-full w-5/6" />
            <div className="h-2.5 bg-gray-100 rounded-full w-2/3" />
            <div className="h-2.5 bg-gray-100 rounded-full w-full" />
            <div className="h-2.5 bg-gray-100 rounded-full w-4/5" />
          </div>
        )}
        {status === "error" && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-100 rounded-lg px-3 py-3">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 leading-relaxed">{error}</p>
          </div>
        )}
        {status === "success" && children}
      </div>
    </div>
  );
}

// ─── Per-agent result renderers ───────────────────────────────────────────────

function TicketAnalysisResult({ data }: { data: TicketAnalysis }) {
  return (
    <>
      <Field label="Classification">
        <div className="flex flex-wrap gap-1.5">
          <Chip className="bg-gray-50 text-gray-700 border-gray-200">{data.category}</Chip>
          <Chip className={priorityBadge[data.priority]}>{capitalize(data.priority)}</Chip>
          <Chip className={sentimentBadge[data.sentiment]}>{capitalize(data.sentiment)}</Chip>
        </div>
      </Field>

      <Field label="Summary">
        <p className="text-xs text-gray-700 leading-relaxed">{data.summary}</p>
      </Field>

      <Field label="Escalation">
        <div
          className={cn(
            "rounded-lg px-3 py-2.5 border",
            data.escalation.shouldEscalate
              ? "bg-amber-50 border-amber-100"
              : "bg-emerald-50 border-emerald-100"
          )}
        >
          <div className="flex items-center gap-1.5 mb-1">
            {data.escalation.shouldEscalate ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            )}
            <span className="text-xs font-semibold text-gray-800">
              {data.escalation.shouldEscalate
                ? `Escalate → ${data.escalation.escalateTo}`
                : "No escalation needed"}
            </span>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">{data.escalation.reason}</p>
        </div>
      </Field>

      <Field label="Suggested Response">
        <div className="max-h-28 overflow-y-auto bg-gray-50 rounded-lg px-3 py-2.5 text-xs text-gray-600 leading-relaxed">
          {data.suggestedResponse}
        </div>
      </Field>
    </>
  );
}

function EscalationResult({ data }: { data: EscalationAgentOutput }) {
  return (
    <>
      <div
        className={cn(
          "rounded-lg px-4 py-3 mb-4 flex items-center gap-3 border",
          data.shouldEscalate ? "bg-red-50 border-red-100" : "bg-emerald-50 border-emerald-100"
        )}
      >
        {data.shouldEscalate ? (
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-900">
            {data.shouldEscalate ? "Escalate" : "No Escalation"}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {data.shouldEscalate && data.escalateTo
              ? `Route to ${data.escalateTo}`
              : "Handle at current tier"}
          </p>
        </div>
        <Chip className={severityBadge[data.severity]}>{capitalize(data.severity)}</Chip>
      </div>

      <Field label="Reason">
        <p className="text-xs text-gray-700 leading-relaxed">{data.reason}</p>
      </Field>

      <Field label="Risk Factors">
        <ul className="space-y-1.5">
          {data.riskFactors.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
              {f}
            </li>
          ))}
        </ul>
      </Field>

      <Field label="Suggested Actions">
        <ol className="space-y-1.5">
          {data.suggestedActions.map((a, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
              <span className="w-4 h-4 rounded-full bg-gray-100 text-gray-500 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              {a}
            </li>
          ))}
        </ol>
      </Field>
    </>
  );
}

function ProductFeedbackResult({ data }: { data: ProductFeedbackAgentOutput }) {
  const totalSignals =
    data.bugs.length + data.featureRequests.length + data.painPoints.length + data.opportunities.length;

  return (
    <>
      {/* Header: priority + product area */}
      <div className="flex items-center gap-2 mb-4">
        <Chip className={priorityBadge[data.priority]}>{capitalize(data.priority)} priority</Chip>
        <span className="text-xs text-gray-500">{data.productArea}</span>
      </div>

      {/* Feature Requests — dedicated section */}
      {data.featureRequests.length > 0 && (
        <Field label={`Feature Requests (${data.featureRequests.length})`}>
          <div className="space-y-2">
            {data.featureRequests.map((fr, i) => (
              <div key={i} className="flex items-start gap-2.5 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-3 h-3 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-900 leading-snug">{fr.title}</p>
                  <p className="text-xs text-indigo-700 leading-relaxed mt-0.5">{fr.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Field>
      )}

      {/* Bugs */}
      {data.bugs.length > 0 && (
        <Field label={`Bugs (${data.bugs.length})`}>
          <div className="space-y-2">
            {data.bugs.map((bug, i) => (
              <div key={i} className="flex items-start gap-2.5 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Bug className="w-3 h-3 text-red-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-red-900 leading-snug">{bug.title}</p>
                  <p className="text-xs text-red-700 leading-relaxed mt-0.5">{bug.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Field>
      )}

      {/* Pain Points */}
      {data.painPoints.length > 0 && (
        <Field label={`Pain Points (${data.painPoints.length})`}>
          <div className="space-y-2">
            {data.painPoints.map((pp, i) => (
              <div key={i} className="flex items-start gap-2.5 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertCircle className="w-3 h-3 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-900 leading-snug">{pp.title}</p>
                  <p className="text-xs text-amber-700 leading-relaxed mt-0.5">{pp.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Field>
      )}

      {/* Product Opportunities */}
      {data.opportunities.length > 0 && (
        <Field label={`Product Opportunities (${data.opportunities.length})`}>
          <div className="space-y-2">
            {data.opportunities.map((opp, i) => (
              <div key={i} className="flex items-start gap-2.5 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Lightbulb className="w-3 h-3 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-900 leading-snug">{opp.title}</p>
                  <p className="text-xs text-emerald-700 leading-relaxed mt-0.5">{opp.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Field>
      )}

      {/* Empty state */}
      {totalSignals === 0 && (
        <p className="text-xs text-gray-400 text-center py-6">No product signals detected</p>
      )}

      {/* Themes */}
      {data.themes.length > 0 && (
        <Field label="Themes">
          <div className="flex flex-wrap gap-1.5">
            {data.themes.map((t) => (
              <Chip key={t} className="bg-violet-50 text-violet-700 border-violet-200">{t}</Chip>
            ))}
          </div>
        </Field>
      )}

      {/* PM Summary */}
      <Field label="PM Summary">
        <div className="bg-violet-50 border border-violet-100 rounded-lg px-3 py-2.5">
          <p className="text-xs text-violet-800 leading-relaxed italic">{data.pmSummary}</p>
        </div>
      </Field>
    </>
  );
}

function KBResult({ data }: { data: KBAgentOutput }) {
  return (
    <>
      <div
        className={cn(
          "rounded-lg px-4 py-3 mb-4 flex items-center gap-3 border",
          data.hasGap ? "bg-amber-50 border-amber-100" : "bg-gray-50 border-gray-100"
        )}
      >
        {data.hasGap ? (
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-gray-400 shrink-0" />
        )}
        <p className="text-sm font-bold text-gray-900">
          {data.hasGap ? "KB Gap Detected" : "No Gap Detected"}
        </p>
      </div>

      {data.hasGap && (
        <>
          <Field label="Gap Summary">
            <p className="text-xs text-gray-700 leading-relaxed">{data.gapSummary}</p>
          </Field>

          <Field label="Suggested Article">
            <div className="bg-teal-50 border border-teal-100 rounded-lg px-3 py-2.5">
              <p className="text-xs font-semibold text-teal-800">
                &ldquo;{data.suggestedArticleTitle}&rdquo;
              </p>
            </div>
          </Field>

          {data.suggestedOutline.length > 0 && (
            <Field label="Article Outline">
              <ol className="space-y-1.5">
                {data.suggestedOutline.map((section, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                    <span className="text-gray-400 font-medium shrink-0">{i + 1}.</span>
                    {section}
                  </li>
                ))}
              </ol>
            </Field>
          )}

          {data.searchKeywords.length > 0 && (
            <Field label="Search Keywords">
              <div className="flex flex-wrap gap-1.5">
                {data.searchKeywords.map((kw) => (
                  <Chip key={kw} className="bg-gray-50 text-gray-600 border-gray-200">
                    <Search className="w-2.5 h-2.5" />
                    {kw}
                  </Chip>
                ))}
              </div>
            </Field>
          )}
        </>
      )}

      {!data.hasGap && data.relatedTopics.length > 0 && (
        <Field label="Related Topics">
          <div className="flex flex-wrap gap-1.5">
            {data.relatedTopics.map((t) => (
              <Chip key={t} className="bg-gray-50 text-gray-600 border-gray-200">
                {t}
              </Chip>
            ))}
          </div>
        </Field>
      )}
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AgentTestMode() {
  const [ticketText, setTicketText] = useState("");
  const [analysisRun, setAnalysisRun] = useState<AgentRun<TicketAnalysis>>(idle());
  const [escalationRun, setEscalationRun] = useState<AgentRun<EscalationAgentOutput>>(idle());
  const [feedbackRun, setFeedbackRun] = useState<AgentRun<ProductFeedbackAgentOutput>>(idle());
  const [kbRun, setKbRun] = useState<AgentRun<KBAgentOutput>>(idle());

  const isRunning = [analysisRun, escalationRun, feedbackRun, kbRun].some(
    (r) => r.status === "loading"
  );
  const hasResults = [analysisRun, escalationRun, feedbackRun, kbRun].some(
    (r) => r.status === "success" || r.status === "error"
  );

  async function runAgent<T>(
    agentId: string,
    setter: React.Dispatch<React.SetStateAction<AgentRun<T>>>
  ) {
    setter({ status: "loading", data: null, error: null });
    try {
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, ticketText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Agent failed.");
      setter({ status: "success", data, error: null });
    } catch (err) {
      setter({
        status: "error",
        data: null,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  function handleRunAll() {
    if (ticketText.trim().length < 10 || isRunning) return;
    runAgent("ticket-analysis", setAnalysisRun);
    runAgent("escalation", setEscalationRun);
    runAgent("product-feedback", setFeedbackRun);
    runAgent("knowledge-base", setKbRun);
  }

  function handleReset() {
    setTicketText("");
    setAnalysisRun(idle());
    setEscalationRun(idle());
    setFeedbackRun(idle());
    setKbRun(idle());
  }

  const canRun = ticketText.trim().length >= 10 && !isRunning;

  return (
    <div className="space-y-6">
      {/* Ticket Input */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <ClipboardPaste className="w-4 h-4 text-gray-400" />
            Support Ticket
          </div>
          <div className="flex items-center gap-3">
            {hasResults && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
            <button
              onClick={() => setTicketText(EXAMPLE_TICKET)}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
            >
              Load example
            </button>
          </div>
        </div>

        <textarea
          value={ticketText}
          onChange={(e) => setTicketText(e.target.value)}
          disabled={isRunning}
          placeholder="Paste a support ticket — email, chat transcript, or form submission…"
          className="w-full h-40 px-5 py-4 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none resize-none leading-relaxed disabled:opacity-60 disabled:bg-gray-50"
        />

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100 bg-gray-50/40">
          <span className="text-xs text-gray-400">
            {ticketText.length > 0 ? `${ticketText.length} characters` : "No ticket yet"}
          </span>
          <button
            onClick={handleRunAll}
            disabled={!canRun}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Running All Agents…
              </>
            ) : (
              <>
                <Play className="w-4 h-4" fill="currentColor" />
                Run All Agents
              </>
            )}
          </button>
        </div>
      </div>

      {/* Agent Result Grid */}
      <div className="grid grid-cols-2 gap-5">
        <ResultCard
          title="Ticket Analysis Agent"
          icon={ScanText}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
          topBorderHex="#6366f1"
          status={analysisRun.status}
          error={analysisRun.error}
        >
          {analysisRun.data && <TicketAnalysisResult data={analysisRun.data} />}
        </ResultCard>

        <ResultCard
          title="Escalation Agent"
          icon={ShieldAlert}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          topBorderHex="#f59e0b"
          status={escalationRun.status}
          error={escalationRun.error}
        >
          {escalationRun.data && <EscalationResult data={escalationRun.data} />}
        </ResultCard>

        <ResultCard
          title="Product Feedback Agent"
          icon={TrendingUp}
          iconBg="bg-violet-50"
          iconColor="text-violet-600"
          topBorderHex="#8b5cf6"
          status={feedbackRun.status}
          error={feedbackRun.error}
        >
          {feedbackRun.data && <ProductFeedbackResult data={feedbackRun.data} />}
        </ResultCard>

        <ResultCard
          title="Knowledge Base Agent"
          icon={BookOpen}
          iconBg="bg-teal-50"
          iconColor="text-teal-600"
          topBorderHex="#14b8a6"
          status={kbRun.status}
          error={kbRun.error}
        >
          {kbRun.data && <KBResult data={kbRun.data} />}
        </ResultCard>
      </div>
    </div>
  );
}
