"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Ticket, CheckCircle, Clock, Star, TrendingUp, TrendingDown, AlertTriangle,
  Zap, ScanText, ShieldAlert, TrendingUp as FeedbackIcon, BookOpen, ArrowRight,
  Activity, Loader2, Database, Bot, Shield, Lightbulb, BarChart2,
  Sparkles, Brain, Target, GitMerge,
} from "lucide-react";
import { getTrendData } from "@/lib/mock-data";
import type { Ticket as TicketType, DashboardStats, AnomalyAlert } from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

// ─── Agent health (static — wired to live status in Phase 5) ─────────────────

const AGENTS = [
  { name: "Ticket Analysis", icon: ScanText, accentColor: "text-indigo-400", ringColor: "bg-indigo-500/10", status: "active" as const, confidence: 94, lastRun: "2 min ago" },
  { name: "Escalation",      icon: ShieldAlert, accentColor: "text-amber-400",  ringColor: "bg-amber-500/10",  status: "active" as const, confidence: 89, lastRun: "8 min ago" },
  { name: "Prod. Feedback",  icon: FeedbackIcon, accentColor: "text-violet-400", ringColor: "bg-violet-500/10", status: "idle"   as const, confidence: 87, lastRun: "3 hr ago" },
  { name: "Knowledge Base",  icon: BookOpen,    accentColor: "text-teal-400",   ringColor: "bg-teal-500/10",   status: "idle"   as const, confidence: 82, lastRun: "6 hr ago" },
];

// ─── Badge maps ───────────────────────────────────────────────────────────────

const PRIORITY_BADGE: Record<string, string> = {
  low:    "bg-white/[0.04] text-[#888] border-[#2a2a2a]",
  normal: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  high:   "bg-amber-500/10 text-amber-400 border-amber-500/20",
  urgent: "bg-red-500/10 text-red-400 border-red-500/20",
};
const STATUS_BADGE: Record<string, string> = {
  open:    "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  solved:  "bg-white/[0.04] text-[#666] border-[#2a2a2a]",
  closed:  "bg-white/[0.04] text-[#555] border-[#2a2a2a]",
};

// ─── Action center item types ─────────────────────────────────────────────────

type ActionType = "kb_gap" | "escalation" | "product_signal" | "trending" | "recommendation";
type Urgency    = "critical" | "high" | "medium" | "low";

interface ActionItem {
  type: ActionType;
  title: string;
  detail: string;
  action: string;
  href: string;
  urgency: Urgency;
  metric?: string;
}

const ACTION_CONFIG: Record<ActionType, { icon: React.ElementType; color: string; ring: string; label: string }> = {
  kb_gap:         { icon: BookOpen,  color: "text-teal-400",   ring: "bg-teal-500/10",   label: "KB Gap" },
  escalation:     { icon: Shield,    color: "text-red-400",    ring: "bg-red-500/10",    label: "Escalation" },
  product_signal: { icon: Sparkles,  color: "text-violet-400", ring: "bg-violet-500/10", label: "Product Signal" },
  trending:       { icon: TrendingUp,color: "text-orange-400", ring: "bg-orange-500/10", label: "Trending" },
  recommendation: { icon: Brain,     color: "text-indigo-400", ring: "bg-indigo-500/10", label: "Recommendation" },
};

const URGENCY_BADGE: Record<Urgency, string> = {
  critical: "text-red-400 bg-red-500/10 border-red-500/20",
  high:     "text-amber-400 bg-amber-500/10 border-amber-500/20",
  medium:   "text-blue-400 bg-blue-500/10 border-blue-500/20",
  low:      "text-[#666] bg-white/[0.04] border-[#222]",
};

// ─── Tooltip ──────────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1a1a1a] border border-[#333] rounded-lg shadow-2xl px-3 py-2">
      <p className="text-[11px] text-[#888] mb-1">{label}</p>
      <p className="text-sm font-semibold text-[#ededed]">{payload[0]?.value} tickets</p>
      {payload[1] && <p className="text-xs text-emerald-400">{payload[1]?.value} resolved</p>}
    </div>
  );
}

// ─── KPI card primitives ──────────────────────────────────────────────────────

interface KPIProps {
  label: string;
  value: string | number;
  subValue?: string;
  delta?: number | null;
  invertDelta?: boolean;
  icon: React.ElementType;
  accentColor: string;
  ringColor: string;
  leftBorder?: string;
  size?: "lg" | "md" | "sm";
}

function KPICard({ label, value, subValue, delta, invertDelta, icon: Icon, accentColor, ringColor, leftBorder, size = "md" }: KPIProps) {
  const isPos = invertDelta ? (delta ?? 0) < 0 : (delta ?? 0) > 0;
  return (
    <div className={cn(
      "bg-[#111111] rounded-xl border border-[#2a2a2a] px-5 py-4 flex flex-col justify-between",
      leftBorder && `border-l-2 ${leftBorder}`
    )}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-[11px] font-medium text-[#777] uppercase tracking-wider leading-tight">{label}</span>
        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center shrink-0", ringColor)}>
          <Icon className={cn("w-3.5 h-3.5", accentColor)} />
        </div>
      </div>
      <div>
        <p className={cn(
          "font-bold text-[#ededed] tracking-tight tabular-nums leading-none",
          size === "lg" ? "text-4xl" : size === "md" ? "text-3xl" : "text-2xl"
        )}>{value}</p>
        {subValue && <p className="text-xs text-[#555] mt-1.5 leading-snug">{subValue}</p>}
        {delta != null && (
          <div className={cn("flex items-center gap-1 mt-2 text-[11px] font-semibold",
            isPos ? "text-emerald-400" : "text-red-400")}>
            {isPos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(delta)}% vs last week
          </div>
        )}
      </div>
    </div>
  );
}

// ─── AI Action Center ─────────────────────────────────────────────────────────

function AIActionCenter({ items }: { items: ActionItem[] }) {
  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1e1e1e]">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-indigo-500/10 flex items-center justify-center">
            <Brain className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <h2 className="text-sm font-semibold text-[#ededed]">AI Action Center</h2>
        </div>
        <Link href="/insights" className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
          All insights <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="divide-y divide-[#1a1a1a] flex-1 overflow-y-auto">
        {items.map((item, i) => {
          const cfg = ACTION_CONFIG[item.type];
          const Icon = cfg.icon;
          return (
            <div key={i} className="flex items-start gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors group">
              <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5", cfg.ring)}>
                <Icon className={cn("w-3.5 h-3.5", cfg.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={cn("text-[10px] font-semibold uppercase tracking-wider shrink-0", cfg.color)}>
                    {cfg.label}
                  </span>
                  <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-full border shrink-0", URGENCY_BADGE[item.urgency])}>
                    {item.urgency}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#cccccc] leading-snug truncate">{item.title}</p>
                <p className="text-[11px] text-[#555] mt-0.5 leading-snug">{item.detail}</p>
              </div>
              <Link href={item.href}
                className="text-[10px] font-semibold text-indigo-400 border border-indigo-500/20 bg-indigo-500/10 px-2 py-1 rounded-md hover:bg-indigo-500/20 transition-colors shrink-0 opacity-0 group-hover:opacity-100 mt-0.5">
                {item.action}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main view ────────────────────────────────────────────────────────────────

export default function OverviewView() {
  const trendData = getTrendData();
  const [overviewData, setOverviewData]   = useState<any>(null);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [insightsData, setInsightsData]   = useState<any>(null);
  const [loading, setLoading]             = useState(true);

  useEffect(() => {
    Promise.allSettled([
      fetch("/api/overview").then((r) => r.json()),
      fetch("/api/analytics?period=7").then((r) => r.json()),
      fetch("/api/insights").then((r) => r.json()),
    ]).then(([ov, an, ins]) => {
      if (ov.status  === "fulfilled") setOverviewData(ov.value);
      if (an.status  === "fulfilled") setAnalyticsData(an.value);
      if (ins.status === "fulfilled") setInsightsData(ins.value);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between animate-pulse">
          <div className="space-y-2"><div className="h-6 w-24 bg-[#1a1a1a] rounded-lg" /><div className="h-3 w-52 bg-[#1a1a1a] rounded" /></div>
          <div className="h-7 w-32 bg-[#1a1a1a] rounded-full" />
        </div>
        {/* Executive KPI row */}
        {["Executive Metrics","AI Intelligence","Product Intelligence"].map((label) => (
          <div key={label}>
            <div className="h-2.5 w-36 bg-[#1a1a1a] rounded animate-pulse mb-3" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-[#111111] rounded-xl border border-[#1e1e1e] px-5 py-4 animate-pulse">
                  <div className="flex items-start justify-between mb-3">
                    <div className="h-2.5 w-20 bg-[#1a1a1a] rounded" />
                    <div className="w-7 h-7 bg-[#1a1a1a] rounded-lg" />
                  </div>
                  <div className="h-8 w-16 bg-[#1a1a1a] rounded mb-2" />
                  <div className="h-2 w-28 bg-[#1a1a1a] rounded" />
                </div>
              ))}
            </div>
          </div>
        ))}
        {/* Chart + Action Center row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3 bg-[#111111] rounded-xl border border-[#1e1e1e] p-5 animate-pulse">
            <div className="h-4 w-28 bg-[#1a1a1a] rounded mb-2" />
            <div className="h-3 w-44 bg-[#1a1a1a] rounded mb-6" />
            <div className="h-[190px] bg-[#1a1a1a] rounded-xl" />
          </div>
          <div className="lg:col-span-2 bg-[#111111] rounded-xl border border-[#1e1e1e] overflow-hidden animate-pulse">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1a1a1a]">
              <div className="h-4 w-32 bg-[#1a1a1a] rounded" />
              <div className="h-3 w-20 bg-[#1a1a1a] rounded" />
            </div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3 border-b border-[#1a1a1a]">
                <div className="w-7 h-7 bg-[#1a1a1a] rounded-lg shrink-0" />
                <div className="flex-1 space-y-2 py-0.5">
                  <div className="h-2.5 bg-[#1a1a1a] rounded w-3/4" />
                  <div className="h-2 bg-[#1a1a1a] rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Agent health row */}
        <div className="bg-[#111111] rounded-xl border border-[#1e1e1e] p-5 animate-pulse">
          <div className="h-4 w-36 bg-[#1a1a1a] rounded mb-5" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-3.5 py-3 bg-[#0d0d0d] rounded-xl border border-[#1a1a1a]">
                <div className="w-8 h-8 bg-[#1a1a1a] rounded-lg shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-2.5 bg-[#1a1a1a] rounded w-3/4" />
                  <div className="h-1.5 bg-[#1a1a1a] rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Table row */}
        <div className="bg-[#111111] rounded-xl border border-[#1e1e1e] overflow-hidden animate-pulse">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a1a1a]">
            <div className="h-4 w-28 bg-[#1a1a1a] rounded" />
          </div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-[#1a1a1a]">
              <div className="h-3 w-16 bg-[#1a1a1a] rounded" />
              <div className="h-3 flex-1 bg-[#1a1a1a] rounded" />
              <div className="h-5 w-20 bg-[#1a1a1a] rounded-full hidden md:block" />
              <div className="h-5 w-14 bg-[#1a1a1a] rounded-full" />
              <div className="h-3 w-16 bg-[#1a1a1a] rounded hidden sm:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Derive metrics ─────────────────────────────────────────────────────────

  const stats: DashboardStats = overviewData?.stats ?? {
    totalTickets: 0, openTickets: 0, resolvedThisWeek: 0, avgResponseHours: 0,
    csat: 0, aiInsightsGenerated: 0, ticketDelta: 0, resolutionDelta: 0,
    responseDelta: 0, csatDelta: 0,
  };
  const recentTickets: TicketType[] = overviewData?.recentTickets ?? [];
  const dataSource = overviewData?.source ?? "mock";

  // Executive row
  const escalationRate: number = analyticsData?.summary?.escalationRate ?? 8;
  const escalationDelta = -2; // mock improvement vs last week

  // AI Intelligence row
  const totalForCoverage = Math.max(stats.totalTickets, 1);
  const aiCoverage = stats.totalTickets > 0
    ? Math.min(100, Math.round((stats.aiInsightsGenerated / totalForCoverage) * 100))
    : 87;
  const kbGapCount = insightsData?.opportunities?.filter((_: any, i: number) => i < 3).length ?? 3;
  const agentActions = 940; // sum of executions across tool registry
  const trendingCount: number = analyticsData?.trendingIssues?.length ?? 4;
  const maxGrowth: number = analyticsData?.trendingIssues?.length > 0
    ? Math.max(...analyticsData.trendingIssues.map((t: any) => t.growthPercent as number))
    : 127;

  // Product Intelligence row
  const frCount: number = insightsData?.featureRequests?.length ?? 8;
  const topFR: string = insightsData?.featureRequests?.[0]?.title ?? "Scheduled exports";
  const topPainPoint: string = insightsData?.painPoints?.[0]?.title ?? "Export failures";
  const topPainCount: number = insightsData?.painPoints?.[0]?.count ?? 6;
  const insightsGenerated: number = stats.aiInsightsGenerated || 2;

  const activeAgentCount = AGENTS.filter((a) => a.status === "active").length;

  // ── AI Action Center items ─────────────────────────────────────────────────

  const demoActions: ActionItem[] = [
    { type: "kb_gap",         title: "Gap: CSV Export Troubleshooting",          detail: "3 tickets reference this topic · No article exists",          action: "Create",  href: "/kb",        urgency: "high",     metric: "3 tickets" },
    { type: "escalation",     title: "CSV export failures → Engineering",        detail: `+127% week-over-week · 5 tickets · Critical severity`,        action: "Workflow", href: "/workflow",  urgency: "critical", metric: "+127%" },
    { type: "product_signal", title: '"Scheduled exports" requested 6×',         detail: "Priority: 88/100 · Data Export · Feature cluster detected",   action: "Insights", href: "/insights",  urgency: "medium",   metric: "88/100" },
    { type: "trending",       title: "Google login broken post-update",          detail: "+85% growth · Authentication · High severity · 4 tickets",    action: "Analyze",  href: "/analytics", urgency: "high",     metric: "+85%" },
    { type: "recommendation", title: "Expand SSO to unlock enterprise growth",   detail: "4 enterprise accounts blocked · ~$120k ARR opportunity",      action: "Insights", href: "/insights",  urgency: "medium",   metric: "4 accounts" },
  ];

  const actionItems: ActionItem[] = [];

  // Populate from real data where available
  if (insightsData?.painPoints?.[0]) {
    const pp = insightsData.painPoints[0];
    actionItems.push({ type: "kb_gap", title: `Gap: ${pp.title.slice(0, 45)}`, detail: `${pp.count} tickets reference this topic`, action: "Create", href: "/kb", urgency: pp.count >= 5 ? "high" : "medium" });
  }
  if (analyticsData?.trendingIssues?.[0]) {
    const ti = analyticsData.trendingIssues[0];
    actionItems.push({ type: "escalation", title: ti.title, detail: `+${ti.growthPercent}% growth · ${ti.ticketCount} tickets · ${ti.severity}`, action: "Workflow", href: "/workflow", urgency: ti.severity as Urgency });
  }
  if (insightsData?.featureRequests?.[0]) {
    const fr = insightsData.featureRequests[0];
    actionItems.push({ type: "product_signal", title: `"${fr.title}" requested ${fr.count}×`, detail: `Priority: ${fr.priorityScore}/100 · ${fr.productArea}`, action: "Insights", href: "/insights", urgency: "medium" });
  }
  if (analyticsData?.trendingIssues?.[1]) {
    const ti = analyticsData.trendingIssues[1];
    actionItems.push({ type: "trending", title: ti.title, detail: `+${ti.growthPercent}% growth · ${ti.productArea}`, action: "Analyze", href: "/analytics", urgency: ti.severity as Urgency });
  }
  if (insightsData?.opportunities?.[0]) {
    const opp = insightsData.opportunities[0];
    actionItems.push({ type: "recommendation", title: opp.title.slice(0, 50), detail: `${opp.signalCount} signals · ${opp.businessImpact} impact`, action: "Insights", href: "/insights", urgency: "medium" });
  }

  // Pad with demo items if not enough real data
  while (actionItems.length < 5) {
    actionItems.push(demoActions[actionItems.length]);
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] space-y-4 lg:space-y-5">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Overview</h1>
          <p className="text-sm text-[#888] mt-0.5">AI-native support operations · Last 30 days</p>
        </div>
        <div className="flex items-center gap-2">
          {dataSource === "database" && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">
              <Database className="w-3 h-3 text-indigo-400" />
              <span className="text-xs font-medium text-indigo-400">Live · Supabase</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-medium text-emerald-400">{activeAgentCount} agents live</span>
          </div>
        </div>
      </div>

      {/* ── ROW 1: Executive Metrics ───────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-semibold text-[#444] uppercase tracking-widest mb-2.5">Executive Metrics</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KPICard
            label="Ticket Volume" value={stats.totalTickets.toLocaleString()}
            subValue={`${stats.openTickets} open · ${stats.resolvedThisWeek} resolved this week`}
            delta={stats.ticketDelta} icon={Ticket}
            accentColor="text-indigo-400" ringColor="bg-indigo-500/10"
            leftBorder="border-l-indigo-500" size="lg"
          />
          <KPICard
            label="Resolution Time" value={stats.avgResponseHours > 0 ? `${stats.avgResponseHours}h` : "2.4h"}
            subValue="Average first response"
            delta={stats.responseDelta ?? -15} invertDelta icon={Clock}
            accentColor="text-amber-400" ringColor="bg-amber-500/10"
            leftBorder="border-l-amber-500" size="lg"
          />
          <KPICard
            label="CSAT Score" value={stats.csat > 0 ? `${stats.csat}` : "4.6"}
            subValue="Out of 5 · Customer satisfaction"
            delta={stats.csatDelta ?? 3} icon={Star}
            accentColor="text-emerald-400" ringColor="bg-emerald-500/10"
            leftBorder="border-l-emerald-500" size="lg"
          />
          <KPICard
            label="Escalation Rate" value={`${escalationRate}%`}
            subValue="Tickets routed to engineering or above"
            delta={escalationDelta} invertDelta icon={Shield}
            accentColor="text-red-400" ringColor="bg-red-500/10"
            leftBorder="border-l-red-500" size="lg"
          />
        </div>
      </div>

      {/* ── ROW 2: AI Intelligence ─────────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-semibold text-[#444] uppercase tracking-widest mb-2.5">AI Intelligence</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KPICard
            label="AI Coverage" value={`${aiCoverage}%`}
            subValue="Tickets analyzed by AI agents"
            icon={Bot} accentColor="text-violet-400" ringColor="bg-violet-500/10" size="md"
          />
          <KPICard
            label="Knowledge Gaps" value={kbGapCount}
            subValue="Unresolved documentation gaps"
            icon={BookOpen} accentColor="text-teal-400" ringColor="bg-teal-500/10" size="md"
          />
          <KPICard
            label="Agent Actions" value={agentActions.toLocaleString()}
            subValue="Tool executions · Last 30 days"
            icon={Zap} accentColor="text-blue-400" ringColor="bg-blue-500/10" size="md"
          />
          <KPICard
            label="Trending Issues" value={trendingCount}
            subValue={`Up to +${maxGrowth}% growth this week`}
            icon={TrendingUp} accentColor="text-orange-400" ringColor="bg-orange-500/10" size="md"
          />
        </div>
      </div>

      {/* ── ROW 3: Product Intelligence ────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-semibold text-[#444] uppercase tracking-widest mb-2.5">Product Intelligence</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KPICard
            label="Feature Requests" value={frCount}
            subValue={`Top: "${topFR.slice(0, 24)}…"`}
            icon={Sparkles} accentColor="text-pink-400" ringColor="bg-pink-500/10" size="md"
          />
          {/* Top Pain Point — text-based card */}
          <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] px-5 py-4">
            <div className="flex items-start justify-between mb-3">
              <span className="text-[11px] font-medium text-[#777] uppercase tracking-wider">Top Pain Point</span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              </div>
            </div>
            <p className="text-sm font-bold text-[#ededed] leading-snug mb-1.5 line-clamp-2">
              {topPainPoint.replace(" & ", " &\n").split("\n")[0]}
            </p>
            <p className="text-xs text-[#555]">{topPainCount} tickets this period</p>
          </div>
          {/* Most Requested Integration — text-based card */}
          <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] px-5 py-4">
            <div className="flex items-start justify-between mb-3">
              <span className="text-[11px] font-medium text-[#777] uppercase tracking-wider">Most Requested</span>
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
                <GitMerge className="w-3.5 h-3.5 text-indigo-400" />
              </div>
            </div>
            <p className="text-sm font-bold text-[#ededed] leading-snug mb-1.5 line-clamp-2">
              {topFR.slice(0, 32)}
            </p>
            <p className="text-xs text-[#555]">Highest priority FR</p>
          </div>
          <KPICard
            label="Insights Generated" value={insightsGenerated}
            subValue="Product intelligence snapshots"
            icon={Target} accentColor="text-violet-400" ringColor="bg-violet-500/10" size="md"
          />
        </div>
      </div>

      {/* ── Chart + AI Action Center ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-5">
        {/* Ticket Volume chart */}
        <div className="lg:col-span-3 bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-[#ededed]">Ticket Volume</h2>
              <p className="text-xs text-[#666] mt-0.5">Submitted vs resolved · 30 days</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#666]">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500" />Submitted</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />Resolved</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={trendData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="ov-sub" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ov-res" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} interval={4} />
              <YAxis tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="count" name="Submitted" stroke="#6366f1" strokeWidth={1.5} fill="url(#ov-sub)" dot={false} />
              <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#34d399" strokeWidth={1.5} fill="url(#ov-res)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* AI Action Center */}
        <div className="lg:col-span-2">
          <AIActionCenter items={actionItems} />
        </div>
      </div>

      {/* ── AI Agent Health ───────────────────────────────────────────────── */}
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#555]" />
            <h2 className="text-sm font-semibold text-[#ededed]">AI Agent Health</h2>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/agents" className="flex items-center gap-1 text-xs text-[#555] hover:text-[#888] transition-colors">
              Agent Center <ArrowRight className="w-3 h-3" />
            </Link>
            <Link href="/workflow" className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
              Run workflow <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {AGENTS.map((agent) => {
            const Icon = agent.icon;
            return (
              <div key={agent.name} className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-[#0d0d0d] border border-[#1e1e1e]">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", agent.ringColor)}>
                  <Icon className={cn("w-4 h-4", agent.accentColor)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={cn("w-1.5 h-1.5 rounded-full shrink-0",
                      agent.status === "active" ? "bg-emerald-500 animate-pulse" : "bg-[#333]")} />
                    <span className="text-xs font-medium text-[#aaa] truncate">{agent.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1 bg-[#1e1e1e] rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full",
                        agent.confidence >= 90 ? "bg-emerald-500" : agent.confidence >= 80 ? "bg-indigo-500" : "bg-amber-500")}
                        style={{ width: `${agent.confidence}%` }} />
                    </div>
                    <span className="text-[10px] text-[#666] font-medium shrink-0">{agent.confidence}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Recent Tickets ─────────────────────────────────────────────────── */}
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e1e]">
          <h2 className="text-sm font-semibold text-[#ededed]">Recent Tickets</h2>
          <Link href="/analyze" className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
            Analyze ticket <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {recentTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center px-8">
            <div className="w-12 h-12 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center mb-3">
              <Ticket className="w-5 h-5 text-[#444]" />
            </div>
            <p className="text-sm font-medium text-[#888] mb-1">No tickets yet</p>
            <p className="text-xs text-[#555] mb-4 max-w-xs">Analyze a ticket manually or connect Zendesk to start importing your support data.</p>
            <div className="flex items-center gap-2">
              <Link href="/analyze" className="px-3 py-1.5 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg hover:bg-indigo-500/20 transition-colors">
                Analyze ticket
              </Link>
              <Link href="/settings" className="px-3 py-1.5 text-xs font-semibold bg-white/[0.04] text-[#888] border border-[#2a2a2a] rounded-lg hover:bg-white/[0.06] transition-colors">
                Connect Zendesk
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-[#1e1e1e] bg-[#0d0d0d]">
                  <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#555] uppercase tracking-wider">ID</th>
                  <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#555] uppercase tracking-wider">Subject</th>
                  <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#555] uppercase tracking-wider hidden md:table-cell">Category</th>
                  <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#555] uppercase tracking-wider">Priority</th>
                  <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#555] uppercase tracking-wider hidden sm:table-cell">Status</th>
                  <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#555] uppercase tracking-wider hidden sm:table-cell">Opened</th>
                </tr>
              </thead>
              <tbody>
                {recentTickets.map((ticket, i) => (
                  <tr key={ticket.id} className={cn("border-b border-[#1e1e1e] hover:bg-white/[0.02] transition-colors", i === recentTickets.length - 1 && "border-0")}>
                    <td className="px-4 py-3"><span className="text-xs font-mono text-[#555]">{ticket.id.slice(0,8)}</span></td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="text-xs font-medium text-[#cccccc] truncate">{ticket.subject}</p>
                      {ticket.customerName && <p className="text-[11px] text-[#555] mt-0.5 truncate">{ticket.customerName}</p>}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-xs text-[#666] bg-white/[0.04] border border-[#2a2a2a] px-2 py-0.5 rounded-full whitespace-nowrap">{ticket.category}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full capitalize border whitespace-nowrap", PRIORITY_BADGE[ticket.priority] ?? PRIORITY_BADGE.normal)}>{ticket.priority}</span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full capitalize border whitespace-nowrap", STATUS_BADGE[ticket.status] ?? STATUS_BADGE.open)}>{ticket.status}</span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell"><span className="text-xs text-[#555] whitespace-nowrap">{formatRelativeTime(ticket.createdAt)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
