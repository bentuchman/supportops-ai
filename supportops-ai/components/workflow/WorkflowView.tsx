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
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowDown,
  Clock,
  Search,
  Network,
  Timer,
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

// ─── Types ────────────────────────────────────────────────────────────────────

type StepStatus = "pending" | "running" | "completed" | "failed";

interface WorkflowStep<T> {
  status: StepStatus;
  startMs: number | null;
  durationMs: number | null;
  output: T | null;
  error: string | null;
}

function mkStep<T>(): WorkflowStep<T> {
  return { status: "pending", startMs: null, durationMs: null, output: null, error: null };
}

// ─── Badge helpers ────────────────────────────────────────────────────────────

const priorityBadge: Record<string, string> = {
  low: "bg-gray-100 text-[#aaaaaa] border-[#333333]",
  normal: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  medium: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  high: "bg-amber-500/10 text-amber-400 border-amber-200",
  urgent: "bg-red-500/10 text-red-400 border-red-200",
  critical: "bg-red-500/10 text-red-400 border-red-200",
};

const sentimentBadge: Record<string, string> = {
  positive: "bg-emerald-500/10 text-emerald-400 border-emerald-200",
  neutral: "bg-gray-100 text-[#aaaaaa] border-[#333333]",
  negative: "bg-red-500/10 text-red-400 border-red-200",
};

const severityBadge: Record<string, string> = {
  low: "bg-gray-100 text-[#aaaaaa] border-[#333333]",
  medium: "bg-amber-500/10 text-amber-400 border-amber-200",
  high: "bg-orange-500/10 text-orange-400 border-orange-200",
  critical: "bg-red-500/10 text-red-400 border-red-200",
};


function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
}

function fmtMs(ms: number) {
  return `${(ms / 1000).toFixed(1)}s`;
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border", className)}>
      {children}
    </span>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 last:mb-0">
      <p className="text-[10px] text-[#666666] uppercase tracking-wider font-medium mb-1.5">{label}</p>
      {children}
    </div>
  );
}

function ConfidenceBar({ value, className }: { value: number; className?: string }) {
  const color = value >= 90 ? "bg-emerald-500/100" : value >= 75 ? "bg-amber-500/100" : "bg-red-500/100";
  const textColor = value >= 90 ? "text-emerald-400" : value >= 75 ? "text-amber-400" : "text-red-400";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full transition-all duration-700", color)} style={{ width: `${value}%` }} />
      </div>
      <span className={cn("text-[10px] font-bold shrink-0 tabular-nums", textColor)}>{value}%</span>
    </div>
  );
}

// ─── Pipeline node (execution chain) ─────────────────────────────────────────

function PipelineNode({
  label,
  icon: Icon,
  iconBg,
  iconColor,
  step,
  summary,
}: {
  label: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  step: WorkflowStep<any>;
  summary?: string;
}) {
  const { status, durationMs, output, error } = step;
  const isPending = status === "pending";
  const isRunning = status === "running";
  const isCompleted = status === "completed";
  const isFailed = status === "failed";
  const confidence = output?.confidence as number | undefined;

  return (
    <div className={cn(
      "rounded-xl border p-4 transition-all duration-300",
      isPending && "border-dashed border-[#333333] bg-[#0d0d0d]",
      isRunning && "border-blue-500/30 bg-blue-500/10/20",
      isCompleted && "border-[#2a2a2a] bg-[#111111] shadow-sm",
      isFailed && "border-red-500/20 bg-red-500/10/20",
    )}>
      {/* Row 1: icon + label + duration + status */}
      <div className="flex items-center gap-2.5">
        <div className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors",
          isCompleted ? iconBg : isRunning ? "bg-blue-500/10" : "bg-[#0d0d0d]",
        )}>
          {isRunning
            ? <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
            : <Icon className={cn("w-4 h-4", isCompleted ? iconColor : "text-gray-300")} />
          }
        </div>
        <span className={cn("text-xs font-semibold flex-1", isPending ? "text-[#666666]" : "text-[#ededed]")}>
          {label}
        </span>
        {durationMs !== null && (
          <div className="flex items-center gap-1 text-[10px] text-[#666666] font-mono">
            <Clock className="w-2.5 h-2.5" />
            {fmtMs(durationMs)}
          </div>
        )}
        {isPending && <span className="w-2 h-2 rounded-full bg-gray-200 shrink-0" />}
        {isRunning && (
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-300 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-400" />
          </span>
        )}
        {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
        {isFailed && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
      </div>

      {/* Row 2: confidence bar */}
      {isCompleted && confidence !== undefined && (
        <ConfidenceBar value={confidence} className="mt-2.5" />
      )}

      {/* Row 3: one-line output summary */}
      {isCompleted && summary && (
        <p className="mt-2 text-[11px] text-[#888888] leading-snug">{summary}</p>
      )}

      {/* Running skeleton */}
      {isRunning && (
        <div className="mt-3 space-y-1.5 animate-pulse">
          <div className="h-1.5 bg-blue-100 rounded-full w-4/5" />
          <div className="h-1.5 bg-blue-100 rounded-full w-3/5" />
        </div>
      )}

      {/* Error */}
      {isFailed && error && (
        <p className="mt-2 text-[11px] text-red-400 leading-snug">{error}</p>
      )}
    </div>
  );
}

// ─── Pipeline connector ───────────────────────────────────────────────────────

function PipelineConnector() {
  return (
    <div className="flex flex-col items-center gap-1 py-2">
      <div className="w-px h-4 bg-gray-200" />
      <div className="flex items-center gap-1.5 bg-[#111111] border border-[#2a2a2a] rounded-full px-3 py-1 shadow-sm">
        <ArrowDown className="w-3 h-3 text-[#666666]" />
        <span className="text-[11px] text-[#888888] font-medium">
          analysis context passed to 3 agents · parallel execution
        </span>
      </div>
      <div className="w-px h-4 bg-gray-200" />
    </div>
  );
}

// ─── Context badge (shown in downstream agent panels) ────────────────────────

function ContextBadge({ analysis }: { analysis: TicketAnalysis }) {
  return (
    <div className="mb-3 flex items-start gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-3 py-2">
      <ScanText className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
      <div>
        <p className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wide mb-0.5">
          Context from Ticket Analysis
        </p>
        <p className="text-xs text-indigo-400">
          {analysis.category} · {cap(analysis.priority)} priority · {cap(analysis.sentiment)} sentiment
        </p>
      </div>
    </div>
  );
}

// ─── Output card shell ────────────────────────────────────────────────────────

function OutputCard({
  title,
  icon: Icon,
  iconBg,
  iconColor,
  topBorderHex,
  step,
  children,
}: {
  title: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  topBorderHex: string;
  step: WorkflowStep<any>;
  children: React.ReactNode;
}) {
  const { status, durationMs, output } = step;
  const confidence = output?.confidence as number | undefined;

  return (
    <div
      className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden flex flex-col"
      style={{ borderTop: `2px solid ${topBorderHex}` }}
    >
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[#1e1e1e]">
        <div className="flex items-center gap-2.5 mb-1">
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", iconBg)}>
            <Icon className={cn("w-4 h-4", iconColor)} />
          </div>
          <h3 className="text-sm font-semibold text-[#ededed] flex-1">{title}</h3>
          {status === "running" && <Loader2 className="w-4 h-4 text-blue-500 animate-spin shrink-0" />}
          {status === "completed" && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
          {status === "failed" && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
        </div>
        {status === "completed" && confidence !== undefined && (
          <div className="flex items-center gap-3 pl-[2.5rem]">
            <ConfidenceBar value={confidence} className="flex-1" />
            {durationMs !== null && (
              <span className="text-[10px] text-[#666666] font-mono shrink-0">{fmtMs(durationMs)}</span>
            )}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="px-5 py-4 flex-1">
        {status === "pending" && (
          <div className="flex items-center justify-center py-10">
            <p className="text-xs text-[#666666]">Waiting for upstream agent</p>
          </div>
        )}
        {status === "running" && (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-2.5 bg-white/[0.06] rounded-full w-3/4" />
            <div className="h-2.5 bg-white/[0.06] rounded-full w-full" />
            <div className="h-2.5 bg-white/[0.06] rounded-full w-5/6" />
            <div className="h-2.5 bg-white/[0.06] rounded-full w-2/3" />
            <div className="h-2.5 bg-white/[0.06] rounded-full w-full" />
          </div>
        )}
        {status === "failed" && (
          <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-3">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-400">{step.error}</p>
          </div>
        )}
        {status === "completed" && children}
      </div>
    </div>
  );
}

// ─── Agent-specific output renderers ─────────────────────────────────────────

function AnalysisOutput({ data }: { data: TicketAnalysis }) {
  return (
    <>
      <Field label="Classification">
        <div className="flex flex-wrap gap-1.5">
          <Chip className="bg-gray-50 text-[#cccccc] border-[#333333]">{data.category}</Chip>
          <Chip className={priorityBadge[data.priority]}>{cap(data.priority)}</Chip>
          <Chip className={sentimentBadge[data.sentiment]}>{cap(data.sentiment)}</Chip>
        </div>
      </Field>
      <Field label="Summary">
        <p className="text-xs text-[#cccccc] leading-relaxed">{data.summary}</p>
      </Field>
      <Field label="Escalation">
        <div className={cn(
          "rounded-lg px-3 py-2.5 border",
          data.escalation.shouldEscalate ? "bg-amber-500/10 border-amber-500/20" : "bg-emerald-500/10 border-emerald-500/20"
        )}>
          <div className="flex items-center gap-1.5 mb-1">
            {data.escalation.shouldEscalate
              ? <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            }
            <span className="text-xs font-semibold text-[#cccccc]">
              {data.escalation.shouldEscalate
                ? `Escalate → ${data.escalation.escalateTo}`
                : "No escalation needed"}
            </span>
          </div>
          <p className="text-xs text-[#aaaaaa] leading-relaxed">{data.escalation.reason}</p>
        </div>
      </Field>
      <Field label="Suggested Response">
        <div className="max-h-28 overflow-y-auto bg-[#0d0d0d] rounded-lg px-3 py-2.5 text-xs text-[#aaaaaa] leading-relaxed">
          {data.suggestedResponse}
        </div>
      </Field>
    </>
  );
}

function EscalationOutput({ data, analysis }: { data: EscalationAgentOutput; analysis?: TicketAnalysis | null }) {
  return (
    <>
      {analysis && <ContextBadge analysis={analysis} />}
      <div className={cn(
        "rounded-lg px-4 py-3 mb-4 flex items-center gap-3 border",
        data.shouldEscalate ? "bg-red-500/10 border-red-500/20" : "bg-emerald-500/10 border-emerald-500/20"
      )}>
        {data.shouldEscalate
          ? <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          : <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
        }
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[#ededed]">
            {data.shouldEscalate ? "Escalate" : "No Escalation"}
          </p>
          <p className="text-xs text-[#888888] truncate">
            {data.shouldEscalate && data.escalateTo ? `Route to ${data.escalateTo}` : "Handle at current tier"}
          </p>
        </div>
        <Chip className={severityBadge[data.severity]}>{cap(data.severity)}</Chip>
      </div>
      <Field label="Reason">
        <p className="text-xs text-[#cccccc] leading-relaxed">{data.reason}</p>
      </Field>
      <Field label="Risk Factors">
        <ul className="space-y-1.5">
          {data.riskFactors.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-[#aaaaaa]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
              {f}
            </li>
          ))}
        </ul>
      </Field>
      <Field label="Suggested Actions">
        <ol className="space-y-1.5">
          {data.suggestedActions.map((a, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-[#aaaaaa]">
              <span className="w-4 h-4 rounded-full bg-white/[0.06] text-[#888888] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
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

function FeedbackOutput({ data, analysis }: { data: ProductFeedbackAgentOutput; analysis?: TicketAnalysis | null }) {
  const totalSignals =
    data.bugs.length + data.featureRequests.length + data.painPoints.length + data.opportunities.length;

  return (
    <>
      {analysis && <ContextBadge analysis={analysis} />}

      {/* Header: priority + product area */}
      <div className="flex items-center gap-2 mb-4">
        <Chip className={priorityBadge[data.priority]}>{cap(data.priority)} priority</Chip>
        <span className="text-xs text-[#888888]">{data.productArea}</span>
      </div>

      {/* Feature Requests — dedicated section */}
      {data.featureRequests.length > 0 && (
        <Field label={`Feature Requests (${data.featureRequests.length})`}>
          <div className="space-y-2">
            {data.featureRequests.map((fr, i) => (
              <div key={i} className="flex items-start gap-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-900 leading-snug">{fr.title}</p>
                  <p className="text-xs text-indigo-400 leading-relaxed mt-0.5">{fr.description}</p>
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
              <div key={i} className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Bug className="w-3 h-3 text-red-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-red-900 leading-snug">{bug.title}</p>
                  <p className="text-xs text-red-400 leading-relaxed mt-0.5">{bug.description}</p>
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
              <div key={i} className="flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertCircle className="w-3 h-3 text-amber-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-900 leading-snug">{pp.title}</p>
                  <p className="text-xs text-amber-400 leading-relaxed mt-0.5">{pp.description}</p>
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
              <div key={i} className="flex items-start gap-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2.5">
                <div className="w-5 h-5 rounded-md bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Lightbulb className="w-3 h-3 text-emerald-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-900 leading-snug">{opp.title}</p>
                  <p className="text-xs text-emerald-400 leading-relaxed mt-0.5">{opp.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Field>
      )}

      {/* Empty state */}
      {totalSignals === 0 && (
        <p className="text-xs text-[#666666] text-center py-6">No product signals detected</p>
      )}

      {/* Themes */}
      {data.themes.length > 0 && (
        <Field label="Themes">
          <div className="flex flex-wrap gap-1.5">
            {data.themes.map((t) => (
              <Chip key={t} className="bg-violet-500/10 text-violet-400 border-violet-200">{t}</Chip>
            ))}
          </div>
        </Field>
      )}

      {/* PM Summary */}
      <Field label="PM Summary">
        <div className="bg-violet-500/10 border border-violet-500/20 rounded-lg px-3 py-2.5">
          <p className="text-xs text-violet-300 leading-relaxed italic">{data.pmSummary}</p>
        </div>
      </Field>
    </>
  );
}

function KBOutput({ data, analysis }: { data: KBAgentOutput; analysis?: TicketAnalysis | null }) {
  return (
    <>
      {analysis && <ContextBadge analysis={analysis} />}
      <div className={cn(
        "rounded-lg px-4 py-3 mb-4 flex items-center gap-3 border",
        data.hasGap ? "bg-amber-500/10 border-amber-500/20" : "bg-gray-50 border-[#2a2a2a]"
      )}>
        {data.hasGap
          ? <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
          : <CheckCircle2 className="w-5 h-5 text-[#666666] shrink-0" />
        }
        <p className="text-sm font-bold text-[#ededed]">
          {data.hasGap ? "KB Gap Detected" : "No Gap Detected"}
        </p>
      </div>
      {data.hasGap && (
        <>
          <Field label="Gap Summary">
            <p className="text-xs text-[#cccccc] leading-relaxed">{data.gapSummary}</p>
          </Field>
          <Field label="Suggested Article">
            <div className="bg-teal-500/10 border border-teal-500/20 rounded-lg px-3 py-2.5">
              <p className="text-xs font-semibold text-teal-300">
                &ldquo;{data.suggestedArticleTitle}&rdquo;
              </p>
            </div>
          </Field>
          {data.suggestedOutline.length > 0 && (
            <Field label="Article Outline">
              <ol className="space-y-1.5">
                {data.suggestedOutline.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-[#aaaaaa]">
                    <span className="text-[#666666] font-medium shrink-0">{i + 1}.</span>
                    {s}
                  </li>
                ))}
              </ol>
            </Field>
          )}
          {data.searchKeywords.length > 0 && (
            <Field label="Search Keywords">
              <div className="flex flex-wrap gap-1.5">
                {data.searchKeywords.map((kw) => (
                  <Chip key={kw} className="bg-gray-50 text-[#aaaaaa] border-[#333333]">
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
              <Chip key={t} className="bg-gray-50 text-[#aaaaaa] border-[#333333]">{t}</Chip>
            ))}
          </div>
        </Field>
      )}
    </>
  );
}

// ─── Example ticket ───────────────────────────────────────────────────────────

const EXAMPLE_TICKET = `From: Marcus Webb <marcus.webb@techcorp.io>
Subject: API rate limits hitting our production sync — urgent

Hi,

We've been getting hammered by 429 errors on your API since yesterday around 3pm UTC. Our automated sync job runs every 15 minutes and pulls ~200 records each time — we've been doing this for 6 months without issues.

Suddenly we're hitting "Rate limit exceeded" errors on about 40% of requests. We've tried spacing out the calls but it's still happening. Nothing changed on our end.

We're on the Business plan and this is blocking our real-time inventory sync. We have an important client demo in 18 hours that depends on this working.

Is there a way to temporarily increase our rate limit, or can you at least tell us what changed? We need this resolved ASAP.

Marcus Webb
CTO, TechCorp`;

// ─── Main component ───────────────────────────────────────────────────────────

export default function WorkflowView() {
  const [ticketText, setTicketText] = useState("");
  const [runStartMs, setRunStartMs] = useState<number | null>(null);
  const [runEndMs, setRunEndMs] = useState<number | null>(null);
  const [analysisStep, setAnalysisStep] = useState<WorkflowStep<TicketAnalysis>>(mkStep());
  const [escalationStep, setEscalationStep] = useState<WorkflowStep<EscalationAgentOutput>>(mkStep());
  const [feedbackStep, setFeedbackStep] = useState<WorkflowStep<ProductFeedbackAgentOutput>>(mkStep());
  const [kbStep, setKbStep] = useState<WorkflowStep<KBAgentOutput>>(mkStep());

  const isRunning = [analysisStep, escalationStep, feedbackStep, kbStep]
    .some((s) => s.status === "running");
  const hasStarted = runStartMs !== null;
  const hasResults = [analysisStep, escalationStep, feedbackStep, kbStep]
    .some((s) => s.status === "completed" || s.status === "failed");
  const totalMs = runStartMs && runEndMs ? runEndMs - runStartMs : null;

  async function runDownstreamStep<T>(
    agentId: string,
    setter: React.Dispatch<React.SetStateAction<WorkflowStep<T>>>,
    analysis: TicketAnalysis,
    capturedTicket: string
  ): Promise<T | null> {
    const startMs = Date.now();
    setter({ status: "running", startMs, durationMs: null, output: null, error: null });
    try {
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, ticketText: capturedTicket, analysisContext: analysis }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Agent failed");
      setter({ status: "completed", startMs, durationMs: Date.now() - startMs, output: data, error: null });
      return data as T;
    } catch (err) {
      setter({
        status: "failed",
        startMs,
        durationMs: Date.now() - startMs,
        output: null,
        error: err instanceof Error ? err.message : "Agent failed",
      });
      return null;
    }
  }

  async function handleOrchestrate() {
    const capturedTicket = ticketText;
    if (capturedTicket.trim().length < 10 || isRunning) return;

    const startMs = Date.now();
    setRunStartMs(startMs);
    setRunEndMs(null);

    // Reset all steps
    setAnalysisStep({ status: "running", startMs, durationMs: null, output: null, error: null });
    setEscalationStep(mkStep());
    setFeedbackStep(mkStep());
    setKbStep(mkStep());

    // ── Step 1: Ticket Analysis ───────────────────────────────────────────────
    const analysisStart = Date.now();
    let analysisOutput: TicketAnalysis | null = null;

    try {
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: "ticket-analysis", ticketText: capturedTicket }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      analysisOutput = data as TicketAnalysis;
      setAnalysisStep({
        status: "completed",
        startMs: analysisStart,
        durationMs: Date.now() - analysisStart,
        output: analysisOutput,
        error: null,
      });
    } catch (err) {
      setAnalysisStep({
        status: "failed",
        startMs: analysisStart,
        durationMs: Date.now() - analysisStart,
        output: null,
        error: err instanceof Error ? err.message : "Analysis failed",
      });
      return;
    }

    // ── Step 2: Downstream agents in parallel (enriched with analysis context) ─
    const [escResult, feedResult, kbResult] = await Promise.allSettled([
      runDownstreamStep("escalation", setEscalationStep, analysisOutput, capturedTicket),
      runDownstreamStep("product-feedback", setFeedbackStep, analysisOutput, capturedTicket),
      runDownstreamStep("knowledge-base", setKbStep, analysisOutput, capturedTicket),
    ]);

    setRunEndMs(Date.now());

    // Persist the complete orchestrated record to DB (fire-and-forget)
    fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketText: capturedTicket,
        source: "workflow",
        analysis: analysisOutput,
        escalation: escResult.status === "fulfilled" ? escResult.value : undefined,
        feedback: feedResult.status === "fulfilled" ? feedResult.value : undefined,
        kb: kbResult.status === "fulfilled" ? kbResult.value : undefined,
      }),
    }).catch((err) => console.error("[workflow] save failed:", err));
  }

  function handleReset() {
    setTicketText("");
    setRunStartMs(null);
    setRunEndMs(null);
    setAnalysisStep(mkStep());
    setEscalationStep(mkStep());
    setFeedbackStep(mkStep());
    setKbStep(mkStep());
  }

  // Computed summaries for pipeline nodes
  const analysisSummary = analysisStep.output
    ? `${analysisStep.output.category} · ${cap(analysisStep.output.priority)} · ${cap(analysisStep.output.sentiment)}`
    : undefined;
  const escalationSummary = escalationStep.output
    ? escalationStep.output.shouldEscalate
      ? `Escalate → ${escalationStep.output.escalateTo} · ${cap(escalationStep.output.severity)}`
      : `No escalation · ${cap(escalationStep.output.severity)} severity`
    : undefined;
  const feedbackSummary = feedbackStep.output
    ? (() => {
        const o = feedbackStep.output!;
        const parts: string[] = [];
        if (o.featureRequests.length > 0) parts.push(`${o.featureRequests.length} FR`);
        if (o.bugs.length > 0) parts.push(`${o.bugs.length} bug${o.bugs.length > 1 ? "s" : ""}`);
        if (o.painPoints.length > 0) parts.push(`${o.painPoints.length} pain point${o.painPoints.length > 1 ? "s" : ""}`);
        return (parts.length > 0 ? parts.join(" · ") : "No signals") + ` · ${o.productArea} · ${cap(o.priority)}`;
      })()
    : undefined;
  const kbSummary = kbStep.output
    ? kbStep.output.hasGap
      ? `Gap: "${kbStep.output.suggestedArticleTitle}"`
      : "No KB gap detected"
    : undefined;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 lg:space-y-6 max-w-6xl">
      {/* ── Page header ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Agent Orchestration</h1>
          <p className="text-sm text-[#888888] mt-0.5">
            Sequential pipeline: analysis first, then 3 agents in parallel with enriched context
          </p>
        </div>
        <div className="flex items-center gap-3">
          {totalMs && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <Timer className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-semibold text-emerald-400">
                Completed in {fmtMs(totalMs)}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0d0d0d] border border-[#2a2a2a] rounded-full">
            <Network className="w-3.5 h-3.5 text-[#888888]" />
            <span className="text-xs font-medium text-[#aaaaaa]">4 agents · 2 steps</span>
          </div>
        </div>
      </div>

      {/* ── Ticket input ──────────────────────────────────────────────────── */}
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#2a2a2a] bg-[#0d0d0d]">
          <div className="flex items-center gap-2 text-sm font-medium text-[#cccccc]">
            <ClipboardPaste className="w-4 h-4 text-[#666666]" />
            Support Ticket
          </div>
          <div className="flex items-center gap-3">
            {hasStarted && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 text-xs text-[#666666] hover:text-[#aaaaaa] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
            <button
              onClick={() => setTicketText(EXAMPLE_TICKET)}
              className="text-xs text-indigo-400 hover:text-indigo-400 font-medium transition-colors"
            >
              Load example
            </button>
          </div>
        </div>
        <textarea
          value={ticketText}
          onChange={(e) => setTicketText(e.target.value)}
          disabled={isRunning}
          placeholder="Paste a support ticket to run the full agent orchestration pipeline…"
          className="w-full h-36 px-5 py-4 text-sm text-[#cccccc] placeholder:text-[#666666] focus:outline-none resize-none leading-relaxed disabled:opacity-60 disabled:bg-gray-50"
        />
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#2a2a2a] bg-[#0d0d0d]">
          <span className="text-xs text-[#666666]">
            {ticketText.length > 0 ? `${ticketText.length} characters` : "No ticket yet"}
          </span>
          <button
            onClick={handleOrchestrate}
            disabled={ticketText.trim().length < 10 || isRunning}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isRunning ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Running Pipeline…</>
            ) : (
              <><Play className="w-4 h-4" fill="currentColor" />Run Orchestration</>
            )}
          </button>
        </div>
      </div>

      {/* ── Pipeline ready state (before first run) ─────────────────────── */}
      {!hasStarted && (
        <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-10 flex flex-col items-center justify-center text-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center">
            <Network className="w-7 h-7 text-[#333]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#666] mb-2">4-agent orchestration pipeline ready</p>
            <p className="text-xs text-[#444] max-w-sm leading-relaxed">
              Paste a support ticket above and click <span className="text-[#666]">Run Orchestration</span>. Analysis runs first, then Escalation, Product Feedback, and KB agents run in parallel with full context.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {[
              { label: "Analysis", color: "bg-indigo-500/40 text-indigo-400 border-indigo-500/20" },
              { label: "→", color: "text-[#444]", plain: true },
              { label: "Escalation", color: "bg-amber-500/40 text-amber-400 border-amber-500/20" },
              { label: "Feedback", color: "bg-violet-500/40 text-violet-400 border-violet-500/20" },
              { label: "KB Agent", color: "bg-teal-500/40 text-teal-400 border-teal-500/20" },
            ].map((item, i) =>
              (item as any).plain
                ? <span key={i} className="text-[#333] text-sm">→</span>
                : <span key={i} className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${item.color}`}>{item.label}</span>
            )}
          </div>
        </div>
      )}

      {/* ── Execution pipeline ────────────────────────────────────────────── */}
      {hasStarted && (
        <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-6">
          <div className="flex items-center gap-2 mb-5">
            <Network className="w-4 h-4 text-[#666666]" />
            <h2 className="text-sm font-semibold text-[#ededed]">Execution Chain</h2>
          </div>

          {/* Step 1 */}
          <div className="mb-1">
            <p className="text-[10px] text-[#666666] uppercase tracking-wider font-medium mb-2">
              Step 1 — Sequential
            </p>
            <PipelineNode
              label="Ticket Analysis Agent"
              icon={ScanText}
              iconBg="bg-indigo-500/10"
              iconColor="text-indigo-400"
              step={analysisStep}
              summary={analysisSummary}
            />
          </div>

          {/* Connector */}
          <PipelineConnector />

          {/* Step 2 */}
          <div>
            <p className="text-[10px] text-[#666666] uppercase tracking-wider font-medium mb-2">
              Step 2 — Parallel (enriched with analysis context)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <PipelineNode
                label="Escalation Agent"
                icon={ShieldAlert}
                iconBg="bg-amber-500/10"
                iconColor="text-amber-400"
                step={escalationStep}
                summary={escalationSummary}
              />
              <PipelineNode
                label="Product Feedback Agent"
                icon={TrendingUp}
                iconBg="bg-violet-500/10"
                iconColor="text-violet-400"
                step={feedbackStep}
                summary={feedbackSummary}
              />
              <PipelineNode
                label="Knowledge Base Agent"
                icon={BookOpen}
                iconBg="bg-teal-500/10"
                iconColor="text-teal-400"
                step={kbStep}
                summary={kbSummary}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Output panels ─────────────────────────────────────────────────── */}
      {hasResults && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
          <OutputCard
            title="Ticket Analysis Agent"
            icon={ScanText}
            iconBg="bg-indigo-500/10"
            iconColor="text-indigo-400"
            topBorderHex="#6366f1"
            step={analysisStep}
          >
            {analysisStep.output && <AnalysisOutput data={analysisStep.output} />}
          </OutputCard>

          <OutputCard
            title="Escalation Agent"
            icon={ShieldAlert}
            iconBg="bg-amber-500/10"
            iconColor="text-amber-400"
            topBorderHex="#f59e0b"
            step={escalationStep}
          >
            {escalationStep.output && (
              <EscalationOutput data={escalationStep.output} analysis={analysisStep.output} />
            )}
          </OutputCard>

          <OutputCard
            title="Product Feedback Agent"
            icon={TrendingUp}
            iconBg="bg-violet-500/10"
            iconColor="text-violet-400"
            topBorderHex="#8b5cf6"
            step={feedbackStep}
          >
            {feedbackStep.output && (
              <FeedbackOutput data={feedbackStep.output} analysis={analysisStep.output} />
            )}
          </OutputCard>

          <OutputCard
            title="Knowledge Base Agent"
            icon={BookOpen}
            iconBg="bg-teal-500/10"
            iconColor="text-teal-400"
            topBorderHex="#14b8a6"
            step={kbStep}
          >
            {kbStep.output && (
              <KBOutput data={kbStep.output} analysis={analysisStep.output} />
            )}
          </OutputCard>
        </div>
      )}
    </div>
  );
}
