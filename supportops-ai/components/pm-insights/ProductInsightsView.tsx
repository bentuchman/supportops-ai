"use client";

import { useState, useEffect } from "react";
import {
  AlertCircle,
  Sparkles,
  Flame,
  Lightbulb,
  FileText,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  RefreshCw,
  Bot,
  BarChart3,
  Target,
  ChevronRight,
  Zap,
  Users,
  Building2,
} from "lucide-react";
import {
  AggregatedPainPoint,
  AggregatedFeatureRequest,
  TrendingIssue,
  InsightOpportunity,
  InsightImpact,
  ProductInsights,
} from "@/lib/types";
import { cn } from "@/lib/utils";

// ─── Badge helpers ────────────────────────────────────────────────────────────

const impactBadge: Record<InsightImpact, string> = {
  critical: "bg-red-500/10 text-red-400 border-red-200",
  high: "bg-orange-500/10 text-orange-400 border-orange-200",
  medium: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  low: "bg-gray-100 text-[#888888] border-[#333333]",
};

const severityBadge = {
  critical: "bg-red-500/10 text-red-400 border-red-200",
  high: "bg-amber-500/10 text-amber-400 border-amber-200",
  medium: "bg-blue-500/10 text-blue-400 border-blue-500/30",
};

const growthColor = {
  critical: "text-red-400 bg-red-500/10 border-red-200",
  high: "text-amber-400 bg-amber-500/10 border-amber-200",
  medium: "text-blue-400 bg-blue-500/10 border-blue-500/30",
};

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function SectionCard({
  title,
  icon: Icon,
  iconBg,
  iconColor,
  badge,
  children,
  className,
}: {
  title: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden", className)}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e1e]">
        <div className="flex items-center gap-2.5">
          <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center shrink-0", iconBg)}>
            <Icon className={cn("w-3.5 h-3.5", iconColor)} />
          </div>
          <h2 className="text-sm font-semibold text-[#ededed]">{title}</h2>
        </div>
        {badge && (
          <span className="text-[11px] font-medium text-[#666666] bg-[#0d0d0d] border border-[#2a2a2a] px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border", className)}>
      {children}
    </span>
  );
}

// ─── Pain Points ──────────────────────────────────────────────────────────────

function PainPointRow({ pp }: { pp: AggregatedPainPoint }) {
  const TrendIcon =
    pp.trend === "rising" ? TrendingUp : pp.trend === "falling" ? TrendingDown : Minus;
  const trendColor =
    pp.trend === "rising" ? "text-red-500" : pp.trend === "falling" ? "text-emerald-500" : "text-[#666666]";

  return (
    <div className="flex items-start gap-3 py-3 border-b border-[#1e1e1e] last:border-0">
      {/* Count badge */}
      <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-sm font-bold text-amber-400">{pp.count}</span>
      </div>
      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-xs font-semibold text-[#ededed] leading-snug truncate">{pp.title}</p>
          <Chip className="bg-gray-50 text-[#888888] border-[#2a2a2a] shrink-0 hidden sm:inline-flex">
            {pp.productArea}
          </Chip>
        </div>
        <p className="text-xs text-[#888888] leading-relaxed line-clamp-2">{pp.description}</p>
      </div>
      {/* Trend */}
      <div className={cn("flex items-center gap-1 shrink-0 text-[11px] font-semibold", trendColor)}>
        <TrendIcon className="w-3 h-3" />
        {pp.trendPercent > 0 ? `+${pp.trendPercent}%` : pp.trend === "stable" ? "—" : `${pp.trendPercent}%`}
      </div>
    </div>
  );
}

// ─── Feature Requests ─────────────────────────────────────────────────────────

function FeatureRequestRow({ fr }: { fr: AggregatedFeatureRequest }) {
  const barColor =
    fr.priorityScore >= 80 ? "bg-indigo-500/100" : fr.priorityScore >= 60 ? "bg-amber-500/100" : "bg-gray-300";
  const scoreColor =
    fr.priorityScore >= 80 ? "text-indigo-400" : fr.priorityScore >= 60 ? "text-amber-400" : "text-[#888888]";

  return (
    <div className="flex items-start gap-3 py-3 border-b border-[#1e1e1e] last:border-0">
      {/* Request count */}
      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-sm font-bold text-indigo-400">{fr.count}</span>
      </div>
      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-xs font-semibold text-[#ededed] leading-snug">{fr.title}</p>
          <span className={cn("text-xs font-bold shrink-0", scoreColor)}>{fr.priorityScore}</span>
        </div>
        {/* Priority bar */}
        <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden mb-1.5">
          <div
            className={cn("h-full rounded-full transition-all duration-700", barColor)}
            style={{ width: `${fr.priorityScore}%` }}
          />
        </div>
        <p className="text-xs text-[#888888] leading-relaxed line-clamp-1">{fr.description}</p>
      </div>
    </div>
  );
}

// ─── Trending Issues ──────────────────────────────────────────────────────────

function TrendingIssueCard({ issue }: { issue: TrendingIssue }) {
  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-4 flex flex-col gap-3">
      {/* Growth badge */}
      <div className="flex items-center justify-between">
        <div className={cn("text-xl font-black tabular-nums", growthColor[issue.severity].split(" ")[0])}>
          +{issue.growthPercent}%
        </div>
        <Chip className={severityBadge[issue.severity]}>{cap(issue.severity)}</Chip>
      </div>
      {/* Title + area */}
      <div>
        <p className="text-sm font-semibold text-[#ededed] leading-snug mb-1">{issue.title}</p>
        <p className="text-xs text-[#888888] leading-relaxed line-clamp-3">{issue.description}</p>
      </div>
      {/* Footer */}
      <div className="flex items-center gap-3 pt-1 border-t border-[#1e1e1e]">
        <span className="text-[11px] text-[#666666] font-medium">
          {issue.ticketCount} ticket{issue.ticketCount > 1 ? "s" : ""}
        </span>
        <Chip className="bg-gray-50 text-[#aaaaaa] border-[#2a2a2a]">{issue.productArea}</Chip>
      </div>
    </div>
  );
}

// ─── Product Opportunities ────────────────────────────────────────────────────

function OpportunityCard({ opp }: { opp: InsightOpportunity }) {
  return (
    <div className="flex gap-4 py-4 border-b border-[#1e1e1e] last:border-0">
      {/* Signal count */}
      <div className="flex flex-col items-center gap-1 shrink-0">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <span className="text-sm font-bold text-emerald-400">{opp.signalCount}</span>
        </div>
        <span className="text-[9px] text-[#666666] font-medium uppercase tracking-wide text-center leading-tight">
          signals
        </span>
      </div>
      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[#ededed] mb-1 leading-snug">{opp.title}</p>
        <p className="text-xs text-[#aaaaaa] leading-relaxed mb-2.5">{opp.description}</p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Building2 className="w-3 h-3 text-[#666666]" />
            <span className="text-[10px] text-[#888888] font-medium">Business:</span>
            <Chip className={impactBadge[opp.businessImpact]}>{cap(opp.businessImpact)}</Chip>
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-3 h-3 text-[#666666]" />
            <span className="text-[10px] text-[#888888] font-medium">User:</span>
            <Chip className={impactBadge[opp.userImpact]}>{cap(opp.userImpact)}</Chip>
          </div>
          <div className="flex flex-wrap gap-1">
            {opp.relatedAreas.map((area) => (
              <Chip key={area} className="bg-gray-50 text-[#aaaaaa] border-[#2a2a2a]">{area}</Chip>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Executive Summary ────────────────────────────────────────────────────────

function ExecutiveSummaryCard({
  summary,
  isGenerating,
  onGenerate,
}: {
  summary: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
}) {
  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e1e]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
            <Bot className="w-3.5 h-3.5 text-violet-400" />
          </div>
          <h2 className="text-sm font-semibold text-[#ededed]">Executive Summary</h2>
        </div>
        <div className="flex items-center gap-2">
          {summary && (
            <button
              onClick={onGenerate}
              disabled={isGenerating}
              className="flex items-center gap-1.5 text-xs text-[#666666] hover:text-[#aaaaaa] disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={cn("w-3 h-3", isGenerating && "animate-spin")} />
              Regenerate
            </button>
          )}
          <span className="text-[11px] font-medium text-[#666666] bg-[#0d0d0d] border border-[#2a2a2a] px-2 py-0.5 rounded-full">
            GPT-4o mini
          </span>
        </div>
      </div>

      <div className="p-5">
        {!summary && !isGenerating && (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center mb-3">
              <Bot className="w-6 h-6 text-violet-400" />
            </div>
            <p className="text-sm font-medium text-[#cccccc] mb-1">
              Generate an executive summary
            </p>
            <p className="text-xs text-[#888888] mb-5 max-w-sm">
              GPT-4o mini will synthesise the insights above into a 150-word brief for your product team.
            </p>
            <button
              onClick={onGenerate}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-violet-600 rounded-lg hover:bg-violet-700 transition-colors shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              Generate Summary
            </button>
          </div>
        )}

        {isGenerating && (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <div className="w-10 h-10 rounded-full bg-violet-500/10 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-violet-500 animate-spin" />
            </div>
            <div className="space-y-2.5 w-full max-w-lg animate-pulse">
              <div className="h-2.5 bg-white/[0.06] rounded-full w-full" />
              <div className="h-2.5 bg-white/[0.06] rounded-full w-5/6" />
              <div className="h-2.5 bg-white/[0.06] rounded-full w-full" />
              <div className="h-2.5 bg-white/[0.06] rounded-full w-4/5" />
              <div className="h-2.5 bg-white/[0.06] rounded-full w-full" />
              <div className="h-2.5 bg-white/[0.06] rounded-full w-3/4" />
            </div>
          </div>
        )}

        {summary && !isGenerating && (
          <div className="max-w-3xl">
            <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl px-5 py-4">
              <p className="text-sm text-violet-300 leading-relaxed">{summary}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main view ────────────────────────────────────────────────────────────────

export default function ProductInsightsView() {
  const [insights, setInsights] = useState<Omit<ProductInsights, "executiveSummary"> | null>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(true);
  const [executiveSummary, setExecutiveSummary] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/insights")
      .then((r) => r.json())
      .then((data) => setInsights(data))
      .catch(() => {
        // Fallback: import seed data client-side on error
        import("@/lib/seed-insights").then(({ getProductInsights }) => setInsights(getProductInsights()));
      })
      .finally(() => setIsLoadingInsights(false));
  }, []);

  async function handleGenerateSummary() {
    setIsGenerating(true);
    setSummaryError(null);
    try {
      const res = await fetch("/api/insights/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(insights),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExecutiveSummary(data.executiveSummary);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : "Failed to generate summary");
    } finally {
      setIsGenerating(false);
    }
  }

  // Show skeleton while loading
  if (isLoadingInsights || !insights) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-5 max-w-[1440px]">
        {/* Header */}
        <div className="flex items-start justify-between animate-pulse">
          <div className="space-y-2"><div className="h-6 w-52 bg-[#1a1a1a] rounded-lg" /><div className="h-3 w-72 bg-[#1a1a1a] rounded" /></div>
          <div className="h-7 w-28 bg-[#1a1a1a] rounded-full" />
        </div>
        {/* Stats strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-[#111111] rounded-xl border border-[#1e1e1e] px-4 py-3.5 flex items-center gap-3">
              <div className="w-9 h-9 bg-[#1a1a1a] rounded-lg shrink-0" />
              <div className="flex-1 space-y-2"><div className="h-2.5 bg-[#1a1a1a] rounded w-2/3" /><div className="h-5 bg-[#1a1a1a] rounded w-1/2" /><div className="h-2 bg-[#1a1a1a] rounded w-3/4" /></div>
            </div>
          ))}
        </div>
        {/* Two section cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-pulse">
          {[...Array(2)].map((_, ci) => (
            <div key={ci} className="bg-[#111111] rounded-xl border border-[#1e1e1e] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a1a1a]">
                <div className="flex items-center gap-2.5"><div className="w-7 h-7 bg-[#1a1a1a] rounded-lg" /><div className="h-4 w-28 bg-[#1a1a1a] rounded" /></div>
                <div className="h-4 w-16 bg-[#1a1a1a] rounded-full" />
              </div>
              <div className="p-5 space-y-3">
                {[...Array(5)].map((_, ri) => (
                  <div key={ri} className="flex items-center gap-3 py-2 border-b border-[#1a1a1a] last:border-0">
                    <div className="w-8 h-8 bg-[#1a1a1a] rounded-lg shrink-0" />
                    <div className="flex-1 space-y-2"><div className="h-2.5 bg-[#1a1a1a] rounded w-4/5" /><div className="h-1.5 bg-[#1a1a1a] rounded-full w-full" /></div>
                    <div className="h-2.5 w-8 bg-[#1a1a1a] rounded shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {/* Trending + Opportunities */}
        <div className="bg-[#111111] rounded-xl border border-[#1e1e1e] animate-pulse">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-[#1a1a1a]"><div className="w-7 h-7 bg-[#1a1a1a] rounded-lg" /><div className="h-4 w-32 bg-[#1a1a1a] rounded" /></div>
          <div className="p-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (<div key={i} className="h-[120px] bg-[#1a1a1a] rounded-xl" />))}
          </div>
        </div>
        <div className="bg-[#111111] rounded-xl border border-[#1e1e1e] animate-pulse">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-[#1a1a1a]"><div className="w-7 h-7 bg-[#1a1a1a] rounded-lg" /><div className="h-4 w-36 bg-[#1a1a1a] rounded" /></div>
          <div className="p-5 space-y-4">
            {[...Array(3)].map((_, i) => (<div key={i} className="h-[80px] bg-[#1a1a1a] rounded-xl" />))}
          </div>
        </div>
      </div>
    );
  }

  const totalSignals =
    insights.painPoints.reduce((s, p) => s + p.count, 0) +
    insights.featureRequests.reduce((s, f) => s + f.count, 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 lg:space-y-6 max-w-[1440px]">
      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Product Insights Engine</h1>
          <p className="text-sm text-[#888888] mt-0.5">
            {insights.ticketsAnalyzed} support tickets analysed · {insights.periodLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-500/10 border border-violet-500/20 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-violet-500" />
            <span className="text-xs font-medium text-violet-400">AI-powered</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0d0d0d] border border-[#2a2a2a] rounded-full">
            <Zap className="w-3.5 h-3.5 text-[#666666]" />
            <span className="text-xs font-medium text-[#aaaaaa]">{totalSignals} signals</span>
          </div>
        </div>
      </div>

      {/* ── Stats strip ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {[
          {
            label: "Pain Points",
            value: insights.painPoints.length,
            sub: `${insights.painPoints.filter((p) => p.trend === "rising").length} rising`,
            icon: AlertCircle,
            bg: "bg-amber-500/10",
            color: "text-amber-400",
            subColor: "text-amber-500",
          },
          {
            label: "Feature Requests",
            value: insights.featureRequests.length,
            sub: `${insights.featureRequests.filter((f) => f.priorityScore >= 80).length} high priority`,
            icon: Sparkles,
            bg: "bg-indigo-500/10",
            color: "text-indigo-400",
            subColor: "text-indigo-500",
          },
          {
            label: "Trending Issues",
            value: insights.trendingIssues.length,
            sub: `${insights.trendingIssues.filter((t) => t.severity === "critical").length} critical`,
            icon: Flame,
            bg: "bg-red-500/10",
            color: "text-red-400",
            subColor: "text-red-500",
          },
          {
            label: "Opportunities",
            value: insights.opportunities.length,
            sub: `${insights.opportunities.filter((o) => o.businessImpact === "critical").length} critical impact`,
            icon: Lightbulb,
            bg: "bg-emerald-500/10",
            color: "text-emerald-400",
            subColor: "text-emerald-500",
          },
        ].map(({ label, value, sub, icon: Icon, bg, color, subColor }) => (
          <div key={label} className="bg-[#111111] rounded-xl border border-[#2a2a2a] px-4 py-3.5 flex items-center gap-3">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", bg)}>
              <Icon className={cn("w-4 h-4", color)} />
            </div>
            <div>
              <p className="text-[11px] text-[#666666] font-medium">{label}</p>
              <p className="text-lg font-bold text-[#ededed] leading-tight">{value}</p>
              <p className={cn("text-[10px] font-medium", subColor)}>{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Pain Points + Feature Requests ───────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
        <SectionCard
          title="Top Pain Points"
          icon={AlertCircle}
          iconBg="bg-amber-500/10"
          iconColor="text-amber-400"
          badge={`${insights.painPoints.length} clusters`}
        >
          <div>
            {insights.painPoints.map((pp) => (
              <PainPointRow key={pp.id} pp={pp} />
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Top Feature Requests"
          icon={Sparkles}
          iconBg="bg-indigo-500/10"
          iconColor="text-indigo-400"
          badge={`${insights.featureRequests.length} requests`}
        >
          <div>
            {insights.featureRequests.map((fr) => (
              <FeatureRequestRow key={fr.id} fr={fr} />
            ))}
          </div>
        </SectionCard>
      </div>

      {/* ── Trending Issues ───────────────────────────────────────────────── */}
      <SectionCard
        title="Trending Issues"
        icon={Flame}
        iconBg="bg-red-500/10"
        iconColor="text-red-400"
        badge="week-over-week growth"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {insights.trendingIssues.map((issue) => (
            <TrendingIssueCard key={issue.id} issue={issue} />
          ))}
        </div>
      </SectionCard>

      {/* ── Product Opportunities ─────────────────────────────────────────── */}
      <SectionCard
        title="Product Opportunities"
        icon={Lightbulb}
        iconBg="bg-emerald-500/10"
        iconColor="text-emerald-400"
        badge={`${insights.opportunities.length} opportunities`}
      >
        <div>
          {insights.opportunities.map((opp) => (
            <OpportunityCard key={opp.id} opp={opp} />
          ))}
        </div>
      </SectionCard>

      {/* ── Executive Summary ─────────────────────────────────────────────── */}
      <ExecutiveSummaryCard
        summary={executiveSummary}
        isGenerating={isGenerating}
        onGenerate={handleGenerateSummary}
      />

      {summaryError && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-xs text-red-400">
          {summaryError}
        </div>
      )}
    </div>
  );
}
