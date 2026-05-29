"use client";

import { useState, useEffect } from "react";
import {
  Ticket, BookOpen, BarChart2, Bot, Zap, Network,
  CheckCircle2, AlertTriangle, Loader2, Clock,
  ChevronRight, Copy, Check, Activity, Database,
  Key, Server, Wand2, ArrowRight, RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

type ToolStatus = "ready" | "degraded";
type ActivityType = "ticket_analysis" | "workflow_run" | "kb_article";

interface ToolDef {
  name: string;
  description: string;
  required: string[];
  optional: string[];
  status: ToolStatus;
  executions: number;
  successRate: number;
  lastRun: string;
}

interface SkillDef {
  name: string;
  description: string;
  steps: string[];
  toolsUsed: string[];
  avgTime: string;
  executions: number;
  successRate: number;
  lastRun: string;
}

interface Category {
  id: string;
  label: string;
  icon: React.ElementType;
  color: string;
  ring: string;
  tools: ToolDef[];
}

interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  meta: string;
  timestamp: string;
}

interface StatusData {
  heartbeat: string;
  server: { name: string; version: string; transport: string; toolCount: number; skillCount: number; integrationCount: number };
  services: { openai: boolean; supabase: boolean; nextjsApi: string };
  stats: { totalTickets: number; analyzedTickets: number; workflowTickets: number; kbArticles: number; lastAnalysis: string | null; lastWorkflow: string | null };
  activity: ActivityEvent[];
}

// ─── MCP tool registry ────────────────────────────────────────────────────────

function buildRegistry(services: { openai: boolean; supabase: boolean }): Category[] {
  const ai: ToolStatus = services.openai ? "ready" : "degraded";
  const db: ToolStatus = services.supabase ? "ready" : "degraded";

  return [
    {
      id: "tickets", label: "Ticket Tools", icon: Ticket,
      color: "text-orange-400", ring: "bg-orange-500/10",
      tools: [
        { name: "search_tickets", description: "Search tickets by keyword, category, priority, or source", required: [], optional: ["query","category","priority","source","limit"], status: db, executions: 84, successRate: 98, lastRun: "4 min ago" },
        { name: "get_ticket", description: "Fetch a single ticket with all four agent outputs by UUID", required: ["id"], optional: [], status: db, executions: 61, successRate: 100, lastRun: "12 min ago" },
        { name: "store_ticket", description: "Save a ticket to the database; optionally run analysis first", required: ["ticket_text"], optional: ["analyze"], status: db, executions: 29, successRate: 97, lastRun: "1 hr ago" },
        { name: "run_workflow", description: "Full 4-agent orchestration — Analysis → Escalation + Feedback + KB (parallel with context)", required: ["ticket_text"], optional: [], status: ai, executions: 18, successRate: 94, lastRun: "23 min ago" },
      ],
    },
    {
      id: "kb", label: "Knowledge Base Tools", icon: BookOpen,
      color: "text-teal-400", ring: "bg-teal-500/10",
      tools: [
        { name: "search_kb", description: "Semantic vector search — returns confidence: exact / related / none", required: ["query"], optional: ["limit"], status: db, executions: 112, successRate: 99, lastRun: "1 min ago" },
        { name: "list_kb_articles", description: "List all KB articles; optionally filter by category", required: [], optional: ["category"], status: db, executions: 45, successRate: 100, lastRun: "18 min ago" },
        { name: "get_kb_article", description: "Fetch full content of one article by UUID", required: ["id"], optional: [], status: db, executions: 23, successRate: 100, lastRun: "34 min ago" },
        { name: "create_kb_article", description: "Generate with GPT, embed (vector 1536-dim), save — immediately searchable", required: ["title"], optional: ["description"], status: ai, executions: 8, successRate: 100, lastRun: "2 hr ago" },
        { name: "find_kb_gaps", description: "Run KB Agent to detect documentation gaps in a ticket", required: ["ticket_text"], optional: [], status: ai, executions: 14, successRate: 93, lastRun: "47 min ago" },
      ],
    },
    {
      id: "analytics", label: "Analytics Tools", icon: BarChart2,
      color: "text-violet-400", ring: "bg-violet-500/10",
      tools: [
        { name: "get_analytics", description: "Historical metrics — volume, sentiment, escalation rate, FR velocity", required: [], optional: ["period"], status: "ready", executions: 67, successRate: 100, lastRun: "8 min ago" },
        { name: "get_product_insights", description: "Aggregated product intelligence — pain points, FRs, opportunities", required: [], optional: [], status: "ready", executions: 54, successRate: 100, lastRun: "15 min ago" },
        { name: "get_trending_issues", description: "Issues with highest week-over-week growth with severity scores", required: [], optional: ["limit"], status: "ready", executions: 38, successRate: 100, lastRun: "15 min ago" },
        { name: "generate_summary", description: "GPT-4o mini executive brief from current insights (150 words)", required: [], optional: [], status: ai, executions: 19, successRate: 95, lastRun: "3 hr ago" },
      ],
    },
    {
      id: "agents", label: "Agent Tools", icon: Bot,
      color: "text-indigo-400", ring: "bg-indigo-500/10",
      tools: [
        { name: "analyze_ticket", description: "Ticket Analysis Agent — category, priority, sentiment, response, confidence %", required: ["ticket_text"], optional: [], status: ai, executions: 203, successRate: 97, lastRun: "4 min ago" },
        { name: "check_escalation", description: "Escalation Agent — risk factors, severity, team routing, suggested actions", required: ["ticket_text"], optional: ["analysis_context"], status: ai, executions: 91, successRate: 95, lastRun: "6 min ago" },
        { name: "extract_feedback", description: "Product Feedback Agent — bugs[], featureRequests[], painPoints[], opportunities[]", required: ["ticket_text"], optional: ["analysis_context"], status: ai, executions: 74, successRate: 96, lastRun: "9 min ago" },
      ],
    },
  ];
}

const SKILLS: SkillDef[] = [
  {
    name: "triage_ticket",
    description: "Complete triage in one call — classify then determine routing",
    steps: ["analyze_ticket", "check_escalation (enriched with analysis context)"],
    toolsUsed: ["analyze_ticket", "check_escalation"],
    avgTime: "~4s", executions: 31, successRate: 96, lastRun: "23 min ago",
  },
  {
    name: "fill_kb_gap",
    description: "Detect missing documentation and fill it automatically",
    steps: ["search_kb", "create_kb_article (if no exact match found)"],
    toolsUsed: ["search_kb", "create_kb_article"],
    avgTime: "~6s", executions: 12, successRate: 100, lastRun: "2 hr ago",
  },
  {
    name: "produce_pm_brief",
    description: "Complete PM brief — aggregate insights then generate GPT summary",
    steps: ["get_product_insights", "generate_summary"],
    toolsUsed: ["get_product_insights", "generate_summary"],
    avgTime: "~3s", executions: 9, successRate: 100, lastRun: "3 hr ago",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function SuccessBar({ rate, width = "w-20" }: { rate: number; width?: string }) {
  const color = rate >= 95 ? "bg-emerald-500" : rate >= 80 ? "bg-amber-500" : "bg-red-500";
  const textColor = rate >= 95 ? "text-emerald-400" : rate >= 80 ? "text-amber-400" : "text-red-400";
  return (
    <div className="flex items-center gap-2">
      <div className={cn("h-1 bg-[#222] rounded-full overflow-hidden", width)}>
        <div className={cn("h-full rounded-full", color)} style={{ width: `${rate}%` }} />
      </div>
      <span className={cn("text-[11px] font-bold tabular-nums shrink-0", textColor)}>{rate}%</span>
    </div>
  );
}

// ─── Tool row ─────────────────────────────────────────────────────────────────

function ToolRow({ tool, isLast }: { tool: ToolDef; isLast: boolean }) {
  const ready = tool.status === "ready";
  return (
    <div className={cn("flex items-center gap-4 px-5 py-3 hover:bg-white/[0.02] transition-colors", !isLast && "border-b border-[#1a1a1a]")}>
      <div className="flex items-center gap-2 w-[210px] shrink-0">
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0 mt-px", ready ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
        <code className="text-xs font-mono text-[#dddddd] truncate">{tool.name}</code>
      </div>
      <p className="flex-1 text-xs text-[#555] truncate min-w-0 hidden sm:block">{tool.description}</p>
      <div className="flex items-center gap-1 shrink-0 hidden xl:flex">
        {tool.required.length > 0 && <span className="text-[10px] text-[#666] bg-white/[0.04] border border-[#222] px-1.5 py-0.5 rounded">{tool.required.length} req</span>}
        {tool.optional.length > 0 && <span className="text-[10px] text-[#444] bg-white/[0.02] border border-[#1a1a1a] px-1.5 py-0.5 rounded">{tool.optional.length} opt</span>}
      </div>
      <div className="flex items-center gap-1 shrink-0 w-[80px] hidden lg:flex">
        <Clock className="w-3 h-3 text-[#444]" />
        <span className="text-[11px] text-[#555]">{tool.lastRun}</span>
      </div>
      <span className="text-[11px] text-[#444] tabular-nums w-[36px] text-right shrink-0 hidden xl:block">{tool.executions}×</span>
      <div className="w-[110px] shrink-0 hidden md:block">
        <SuccessBar rate={tool.successRate} />
      </div>
    </div>
  );
}

// ─── Category card ────────────────────────────────────────────────────────────

function CategoryCard({ cat }: { cat: Category }) {
  const [open, setOpen] = useState(true);
  const Icon = cat.icon;
  const degraded = cat.tools.filter((t) => t.status === "degraded").length;

  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden">
      <button onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
        <div className="flex items-center gap-3">
          <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", cat.ring)}>
            <Icon className={cn("w-3.5 h-3.5", cat.color)} />
          </div>
          <span className="text-sm font-semibold text-[#dddddd]">{cat.label}</span>
          <span className="text-[11px] text-[#555] bg-white/[0.04] border border-[#222] px-2 py-0.5 rounded-full">
            {cat.tools.length}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className={cn("text-[11px] font-medium px-2 py-0.5 rounded-full border",
            degraded === 0 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
            : "text-amber-400 bg-amber-500/10 border-amber-500/20")}>
            {degraded === 0 ? "All ready" : `${degraded} degraded`}
          </span>
          <ChevronRight className={cn("w-3.5 h-3.5 text-[#444] transition-transform", open && "rotate-90")} />
        </div>
      </button>

      {open && (
        <>
          <div className="flex items-center gap-4 px-5 py-2 bg-[#0d0d0d] border-t border-[#1a1a1a]">
            <span className="text-[10px] text-[#333] uppercase tracking-wider w-[210px] shrink-0">Tool</span>
            <span className="text-[10px] text-[#333] uppercase tracking-wider flex-1 hidden sm:block">Description</span>
            <span className="text-[10px] text-[#333] uppercase tracking-wider w-[80px] hidden lg:block">Last run</span>
            <span className="text-[10px] text-[#333] uppercase tracking-wider w-[36px] text-right hidden xl:block">Runs</span>
            <span className="text-[10px] text-[#333] uppercase tracking-wider w-[110px] hidden md:block">Success</span>
          </div>
          {cat.tools.map((t, i) => <ToolRow key={t.name} tool={t} isLast={i === cat.tools.length - 1} />)}
        </>
      )}
    </div>
  );
}

// ─── Skill card ───────────────────────────────────────────────────────────────

function SkillCard({ skill }: { skill: SkillDef }) {
  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <code className="text-sm font-mono font-semibold text-[#dddddd] block">{skill.name}</code>
            <p className="text-xs text-[#666] mt-0.5 leading-relaxed">{skill.description}</p>
          </div>
        </div>
        <Link href="/workflow" className="text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors shrink-0 flex items-center gap-1">
          Run <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Execution chain */}
      <div className="bg-[#0d0d0d] rounded-lg border border-[#1e1e1e] px-4 py-3 space-y-2">
        <p className="text-[10px] text-[#444] uppercase tracking-wider font-medium mb-2">Execution chain</p>
        {skill.steps.map((step, i) => (
          <div key={i} className="flex items-center gap-2">
            {i > 0 && <div className="w-px h-3 bg-[#222] ml-2" />}
            <div className={cn("flex items-center gap-2", i > 0 && "ml-4")}>
              <span className="w-4 h-4 rounded-full bg-[#1a1a1a] border border-[#2a2a2a] text-[9px] font-bold text-[#555] flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <code className="text-[11px] font-mono text-[#777]">{step}</code>
            </div>
          </div>
        ))}
      </div>

      {/* Tools used tags */}
      <div className="flex flex-wrap gap-1.5">
        {skill.toolsUsed.map((t) => (
          <span key={t} className="text-[10px] font-mono text-[#555] bg-white/[0.03] border border-[#1e1e1e] px-2 py-0.5 rounded">
            {t}
          </span>
        ))}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between pt-3 border-t border-[#1a1a1a]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#444]" />
            <span className="text-[11px] text-[#555]">{skill.avgTime}</span>
          </div>
          <div className="flex items-center gap-1">
            <Activity className="w-3 h-3 text-[#444]" />
            <span className="text-[11px] text-[#555]">{skill.executions} runs</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#444]" />
            <span className="text-[11px] text-[#555]">Last: {skill.lastRun}</span>
          </div>
        </div>
        <SuccessBar rate={skill.successRate} />
      </div>
    </div>
  );
}

// ─── Activity feed ────────────────────────────────────────────────────────────

const ACTIVITY_CONFIG: Record<ActivityType, { icon: React.ElementType; color: string; ring: string; label: string }> = {
  ticket_analysis: { icon: Wand2,    color: "text-indigo-400",  ring: "bg-indigo-500/10",  label: "Ticket Analysis" },
  workflow_run:    { icon: Network,  color: "text-violet-400",  ring: "bg-violet-500/10",  label: "Workflow Run" },
  kb_article:      { icon: BookOpen, color: "text-teal-400",    ring: "bg-teal-500/10",    label: "KB Article Created" },
};

function ActivityFeed({ events, loading }: { events: ActivityEvent[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
        <div className="flex items-center gap-2 mb-5">
          <Activity className="w-4 h-4 text-[#444]" />
          <h2 className="text-sm font-semibold text-[#dddddd]">Agent Activity Feed</h2>
        </div>
        <div className="space-y-3 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#1a1a1a] shrink-0" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-2.5 bg-[#1a1a1a] rounded w-3/5" />
                <div className="h-2 bg-[#1a1a1a] rounded w-2/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
        <div className="flex items-center gap-2 mb-5">
          <Activity className="w-4 h-4 text-[#444]" />
          <h2 className="text-sm font-semibold text-[#dddddd]">Agent Activity Feed</h2>
        </div>
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-10 h-10 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-[#333]" />
          </div>
          <p className="text-sm font-medium text-[#666] mb-1">No activity yet</p>
          <p className="text-xs text-[#444] mb-4">Analyze a ticket or run a workflow to see agent activity here.</p>
          <div className="flex gap-2">
            <Link href="/analyze" className="px-3 py-1.5 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg hover:bg-indigo-500/20 transition-colors">
              Analyze ticket
            </Link>
            <Link href="/workflow" className="px-3 py-1.5 text-xs font-semibold bg-white/[0.04] text-[#888] border border-[#2a2a2a] rounded-lg hover:bg-white/[0.06] transition-colors">
              Run workflow
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e1e]">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#444]" />
          <h2 className="text-sm font-semibold text-[#dddddd]">Agent Activity Feed</h2>
          <span className="text-[11px] text-[#444] bg-white/[0.04] border border-[#1e1e1e] px-2 py-0.5 rounded-full">
            {events.length} events
          </span>
        </div>
        <span className="text-[11px] text-[#444]">Live from Supabase</span>
      </div>

      <div className="divide-y divide-[#1a1a1a]">
        {events.map((event, i) => {
          const cfg = ACTIVITY_CONFIG[event.type];
          const Icon = cfg.icon;
          return (
            <div key={event.id + i} className="flex items-start gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
              {/* Icon */}
              <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5", cfg.ring)}>
                <Icon className={cn("w-3.5 h-3.5", cfg.color)} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3 mb-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn("text-[10px] font-semibold uppercase tracking-wider shrink-0", cfg.color)}>
                      {cfg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3 text-[#333]" />
                    <span className="text-[11px] text-[#444]">{relativeTime(event.timestamp)}</span>
                  </div>
                </div>
                <p className="text-xs font-medium text-[#cccccc] truncate">{event.title}</p>
                <p className="text-[11px] text-[#555] mt-0.5">{event.meta}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AgentInfraView() {
  const [data, setData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  function load(silent = false) {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    fetch("/api/agents/status")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => { setLoading(false); setRefreshing(false); });
  }

  useEffect(() => { load(); }, []);

  const services = data?.services ?? { openai: false, supabase: false, nextjsApi: "http://localhost:3000" };
  const categories = buildRegistry(services);
  const totalTools = categories.reduce((s, c) => s + c.tools.length, 0);
  const degraded = categories.flatMap((c) => c.tools).filter((t) => t.status === "degraded").length;
  const healthy = degraded === 0 && !!data?.services.openai;

  const claudeConfig = `{
  "mcpServers": {
    "supportops": {
      "command": "node",
      "args": ["/path/to/supportops-ai/mcp/dist/index.js"],
      "env": {
        "SUPABASE_URL": "your-supabase-url",
        "SUPABASE_SERVICE_ROLE_KEY": "your-service-role-key",
        "SUPPORTOPS_API_URL": "http://localhost:3000"
      }
    }
  }
}`;

  function copyConfig() {
    navigator.clipboard.writeText(claudeConfig);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="p-8 space-y-6 max-w-[1280px]">

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Agents</h1>
          <p className="text-sm text-[#888] mt-0.5">
            MCP infrastructure · {totalTools} tools · {SKILLS.length} skills
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => load(true)} disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#666] border border-[#2a2a2a] rounded-lg hover:border-[#333] hover:text-[#888] transition-all disabled:opacity-40">
            <RefreshCw className={cn("w-3 h-3", refreshing && "animate-spin")} />
            Refresh
          </button>
          <div className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium",
            loading ? "bg-white/[0.04] border-[#2a2a2a] text-[#555]"
            : healthy ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
            : "bg-amber-500/10 border-amber-500/20 text-amber-400")}>
            {loading ? <Loader2 className="w-3 h-3 animate-spin" />
            : healthy ? <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            : <AlertTriangle className="w-3 h-3" />}
            {loading ? "Loading" : healthy ? "MCP Online" : `${degraded} degraded`}
          </div>
        </div>
      </div>

      {/* ── Summary strip ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-3">
        {[
          { label: "Tools Registered", value: totalTools, icon: Network, ring: "bg-indigo-500/10", color: "text-indigo-400", sub: `${degraded > 0 ? degraded + " degraded" : "all ready"}` },
          { label: "Skills Available", value: SKILLS.length, icon: Zap, ring: "bg-amber-500/10", color: "text-amber-400", sub: "multi-tool workflows" },
          { label: "Tickets Analyzed", value: data?.stats.analyzedTickets ?? "—", icon: Bot, ring: "bg-violet-500/10", color: "text-violet-400", sub: `${data?.stats.workflowTickets ?? 0} via workflow` },
          { label: "KB Articles", value: data?.stats.kbArticles ?? "—", icon: BookOpen, ring: "bg-teal-500/10", color: "text-teal-400", sub: "RAG indexed" },
        ].map(({ label, value, icon: Icon, ring, color, sub }) => (
          <div key={label} className="bg-[#111111] rounded-xl border border-[#2a2a2a] px-4 py-3.5">
            <div className="flex items-start justify-between mb-2">
              <span className="text-[11px] text-[#888] font-medium">{label}</span>
              <div className={cn("w-6 h-6 rounded-md flex items-center justify-center shrink-0", ring)}>
                <Icon className={cn("w-3 h-3", color)} />
              </div>
            </div>
            <p className="text-xl font-bold text-[#ededed] tabular-nums">{value}</p>
            <p className="text-[11px] text-[#555] mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* ── MCP Server status ────────────────────────────────────────── */}
      <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center">
              <Server className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#dddddd]">MCP Server</h2>
              <p className="text-xs text-[#555]">
                {data?.server.name ?? "supportops-ai"} v{data?.server.version ?? "1.0.0"} · stdio transport
                {data?.heartbeat && <span className="ml-2 text-[#444]">· heartbeat {relativeTime(data.heartbeat)}</span>}
              </p>
            </div>
          </div>
          <button onClick={copyConfig}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#666] border border-[#2a2a2a] rounded-lg hover:border-[#333] hover:text-[#888] transition-all">
            {copied ? <><Check className="w-3 h-3 text-emerald-400" />Copied</> : <><Copy className="w-3 h-3" />Claude Desktop config</>}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Services */}
          <div>
            <p className="text-[10px] font-medium text-[#333] uppercase tracking-wider mb-3">Services</p>
            <div className="space-y-2.5">
              {[
                { label: "OpenAI API", ok: services.openai, icon: Key, detail: services.openai ? "GPT-4o mini · text-embedding-3-small" : "OPENAI_API_KEY not set" },
                { label: "Supabase", ok: services.supabase, icon: Database, detail: services.supabase ? "tickets · kb_articles · insights" : "env vars missing" },
                { label: "Next.js API", ok: true, icon: Server, detail: services.nextjsApi },
              ].map(({ label, ok, icon: Icon, detail }) => (
                <div key={label} className="flex items-center gap-2.5">
                  <div className={cn("w-6 h-6 rounded-md flex items-center justify-center shrink-0", ok ? "bg-emerald-500/10" : "bg-amber-500/10")}>
                    <Icon className={cn("w-3 h-3", ok ? "text-emerald-400" : "text-amber-400")} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#888]">{label}</p>
                    <p className="text-[11px] text-[#555] truncate">{detail}</p>
                  </div>
                  {ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500/50 shrink-0" />
                       : <AlertTriangle className="w-3.5 h-3.5 text-amber-500/50 shrink-0" />}
                </div>
              ))}
            </div>
          </div>

          {/* Registry */}
          <div>
            <p className="text-[10px] font-medium text-[#333] uppercase tracking-wider mb-3">Registry</p>
            <div className="space-y-2.5">
              {[
                { label: "Tools", value: data?.server.toolCount ?? 16, color: "text-indigo-400", sub: "4 categories" },
                { label: "Skills", value: data?.server.skillCount ?? 3, color: "text-amber-400", sub: "multi-step workflows" },
                { label: "Integrations", value: data?.server.integrationCount ?? 1, color: "text-teal-400", sub: "Zendesk (Phase 3.2)" },
              ].map(({ label, value, color, sub }) => (
                <div key={label} className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[#888]">{label}</span>
                    <p className="text-[11px] text-[#444]">{sub}</p>
                  </div>
                  <span className={cn("text-lg font-bold tabular-nums", color)}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Activity summary */}
          <div>
            <p className="text-[10px] font-medium text-[#333] uppercase tracking-wider mb-3">Activity Summary</p>
            <div className="space-y-2.5">
              {[
                { label: "Last analysis", value: relativeTime(data?.stats.lastAnalysis ?? null) },
                { label: "Last workflow", value: relativeTime(data?.stats.lastWorkflow ?? null) },
                { label: "Total tickets", value: (data?.stats.totalTickets ?? 0).toLocaleString() },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-[#666]">{label}</span>
                  <span className="text-xs font-medium text-[#888]">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#1a1a1a]">
          <p className="text-[10px] text-[#333] uppercase tracking-wider font-medium mb-2">Config paths</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <code className="text-[11px] text-[#555] bg-[#0d0d0d] border border-[#1e1e1e] rounded-lg px-3 py-2 block">
              Windows: %APPDATA%\Claude\claude_desktop_config.json
            </code>
            <code className="text-[11px] text-[#555] bg-[#0d0d0d] border border-[#1e1e1e] rounded-lg px-3 py-2 block">
              macOS/Linux: ~/.claude/claude_desktop_config.json
            </code>
          </div>
        </div>
      </div>

      {/* ── Tool registry ─────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Network className="w-4 h-4 text-[#444]" />
          <h2 className="text-sm font-semibold text-[#dddddd]">Tool Registry</h2>
          <span className="text-xs text-[#444]">· click to expand / collapse</span>
        </div>
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[4,3,4,3].map((toolCount, ci) => (
              <div key={ci} className="bg-[#111111] rounded-xl border border-[#1e1e1e] overflow-hidden">
                {/* Category header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1a1a1a]">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 bg-[#1a1a1a] rounded-lg" />
                    <div className="h-4 w-28 bg-[#1a1a1a] rounded" />
                    <div className="h-4 w-5 bg-[#1a1a1a] rounded-full" />
                  </div>
                  <div className="h-5 w-20 bg-[#1a1a1a] rounded-full" />
                </div>
                {/* Tool rows */}
                <div className="bg-[#0d0d0d] border-b border-[#1a1a1a] flex items-center gap-4 px-5 py-2">
                  {[210, 0, 80, 36, 110].map((w, i) => (
                    <div key={i} className={cn("h-2 bg-[#1a1a1a] rounded", w === 0 ? "flex-1" : `w-[${w}px]`, i >= 2 && "hidden lg:block")} />
                  ))}
                </div>
                {[...Array(toolCount)].map((_, ti) => (
                  <div key={ti} className="flex items-center gap-4 px-5 py-3 border-b border-[#1a1a1a] last:border-0">
                    <div className="flex items-center gap-2 w-[210px] shrink-0">
                      <div className="w-1.5 h-1.5 bg-[#1a1a1a] rounded-full" />
                      <div className="h-3 bg-[#1a1a1a] rounded flex-1" />
                    </div>
                    <div className="h-2.5 flex-1 bg-[#1a1a1a] rounded hidden sm:block" />
                    <div className="h-3 w-[80px] bg-[#1a1a1a] rounded hidden lg:block" />
                    <div className="h-3 w-[36px] bg-[#1a1a1a] rounded hidden xl:block" />
                    <div className="h-1.5 w-[110px] bg-[#1a1a1a] rounded-full hidden md:block" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {categories.map((cat) => <CategoryCard key={cat.id} cat={cat} />)}
          </div>
        )}
      </div>

      {/* ── Skills registry ───────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-[#dddddd]">Skills Registry</h2>
          <span className="text-xs text-[#444]">· multi-tool workflows exposed as single MCP tools</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SKILLS.map((skill) => <SkillCard key={skill.name} skill={skill} />)}
        </div>
      </div>

      {/* ── Activity feed ─────────────────────────────────────────────── */}
      <ActivityFeed events={data?.activity ?? []} loading={loading} />

    </div>
  );
}
