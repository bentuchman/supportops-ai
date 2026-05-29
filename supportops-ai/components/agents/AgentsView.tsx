"use client";

import { useState } from "react";
import AgentTestMode from "@/components/agents/AgentTestMode";
import {
  Bot,
  ScanText,
  ShieldAlert,
  TrendingUp,
  BookOpen,
  Play,
  Loader2,
  Clock,
  Zap,
  Activity,
  CheckCircle2,
  FlaskConical,
  AlertCircle,
  Info,
  Server,
} from "lucide-react";
import { cn } from "@/lib/utils";

type AgentStatus = "active" | "idle" | "running" | "error";
type OutputItemType = "info" | "warning" | "success";

interface OutputItem {
  text: string;
  type: OutputItemType;
}

interface AgentDef {
  id: string;
  name: string;
  purpose: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  topBorderHex: string;
  barColor: string;
  status: AgentStatus;
  lastRun: string;
  duration: string;
  ticketsProcessed: number;
  totalRuns: number;
  confidence: number;
  model: string;
  output: OutputItem[];
}

const INITIAL_AGENTS: AgentDef[] = [
  {
    id: "ticket-analysis",
    name: "Ticket Analysis Agent",
    purpose:
      "Classifies and enriches every incoming ticket — extracting category, priority, sentiment, and confidence score in real time.",
    icon: ScanText,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    topBorderHex: "#6366f1",
    barColor: "bg-indigo-500",
    status: "active",
    lastRun: "2 min ago",
    duration: "1.8s",
    ticketsProcessed: 14,
    totalRuns: 1204,
    confidence: 94,
    model: "GPT-4o mini",
    output: [
      { text: "14 tickets auto-classified in last batch", type: "info" },
      { text: "Billing spike detected: 31% above 7-day baseline", type: "warning" },
      { text: "2 tickets flagged for manual review", type: "info" },
    ],
  },
  {
    id: "escalation",
    name: "Escalation Agent",
    purpose:
      "Monitors tickets for escalation signals — frustrated tone, SLA risk, VIP accounts, and unresolved repeats — routing them to the right team.",
    icon: ShieldAlert,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    topBorderHex: "#f59e0b",
    barColor: "bg-amber-500",
    status: "active",
    lastRun: "8 min ago",
    duration: "2.1s",
    ticketsProcessed: 3,
    totalRuns: 892,
    confidence: 89,
    model: "GPT-4o mini",
    output: [
      { text: "Acme Corp checkout outage → Engineering (Critical)", type: "warning" },
      { text: "2 VIP accounts flagged for priority handling", type: "warning" },
      { text: "Avg escalation confidence: 91% this week", type: "info" },
    ],
  },
  {
    id: "product-feedback",
    name: "Product Feedback Agent",
    purpose:
      "Surfaces product signals from support data — clustering feature requests, pain points, and bug themes into actionable insights for product managers.",
    icon: TrendingUp,
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    topBorderHex: "#8b5cf6",
    barColor: "bg-violet-500",
    status: "idle",
    lastRun: "3 hr ago",
    duration: "4.2s",
    ticketsProcessed: 47,
    totalRuns: 312,
    confidence: 87,
    model: "GPT-4o mini",
    output: [
      { text: "Top FR: CSV bulk export — 12 mentions this week", type: "info" },
      { text: "Pain point cluster: Onboarding confusion (8 tickets)", type: "info" },
      { text: "3 feedback themes sent to PM dashboard", type: "success" },
    ],
  },
  {
    id: "knowledge-base",
    name: "Knowledge Base Agent",
    purpose:
      "Detects KB gaps by identifying recurring questions with no article match, then generates structured article outlines for each gap found.",
    icon: BookOpen,
    iconBg: "bg-teal-50",
    iconColor: "text-teal-600",
    topBorderHex: "#14b8a6",
    barColor: "bg-teal-500",
    status: "idle",
    lastRun: "6 hr ago",
    duration: "3.6s",
    ticketsProcessed: 23,
    totalRuns: 156,
    confidence: 82,
    model: "GPT-4o mini",
    output: [
      { text: "Gap detected: SSO error codes not documented", type: "warning" },
      { text: "Gap: Webhook retry behavior undocumented", type: "warning" },
      { text: "2 article outlines generated and queued", type: "success" },
    ],
  },
];

const statusConfig: Record<AgentStatus, { label: string; dot: string; badge: string }> = {
  active: {
    label: "Active",
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  idle: {
    label: "Idle",
    dot: "bg-gray-300",
    badge: "bg-gray-100 text-gray-500 border-gray-200",
  },
  running: {
    label: "Running",
    dot: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
  },
  error: {
    label: "Error",
    dot: "bg-red-500",
    badge: "bg-red-50 text-red-700 border-red-200",
  },
};

const outputIconConfig: Record<OutputItemType, { icon: React.ElementType; color: string }> = {
  info: { icon: Info, color: "text-blue-400" },
  warning: { icon: AlertCircle, color: "text-amber-500" },
  success: { icon: CheckCircle2, color: "text-emerald-500" },
};

function AgentCard({ agent, onRun }: { agent: AgentDef; onRun: (id: string) => void }) {
  const AgentIcon = agent.icon;
  const sc = statusConfig[agent.status];
  const isRunning = agent.status === "running";

  return (
    <div
      className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col"
      style={{ borderTop: `2px solid ${agent.topBorderHex}` }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", agent.iconBg)}>
              <AgentIcon className={cn("w-5 h-5", agent.iconColor)} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900 leading-snug">{agent.name}</h3>
              <div className="flex items-center gap-1.5 mt-1">
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    sc.dot,
                    (agent.status === "active" || isRunning) && "animate-pulse"
                  )}
                />
                <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border", sc.badge)}>
                  {isRunning && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                  {sc.label}
                </span>
              </div>
            </div>
          </div>
          <span className="text-[10px] font-medium text-gray-400 bg-gray-50 border border-gray-100 px-2 py-1 rounded-md shrink-0 mt-0.5">
            {agent.model}
          </span>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed">{agent.purpose}</p>
      </div>

      <div className="border-t border-gray-50" />

      {/* Stats */}
      <div className="px-5 py-3.5">
        <div className="grid grid-cols-3 gap-3 mb-3.5">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">Last Run</p>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-gray-400 shrink-0" />
              <span className="text-xs font-semibold text-gray-700">{agent.lastRun}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">Processed</p>
            <span className="text-xs font-semibold text-gray-700">{agent.ticketsProcessed} tickets</span>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-0.5">All-Time Runs</p>
            <span className="text-xs font-semibold text-gray-700">{agent.totalRuns.toLocaleString()}</span>
          </div>
        </div>

        {/* Confidence Bar */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Confidence Score</p>
            <span
              className={cn(
                "text-xs font-bold",
                agent.confidence >= 90
                  ? "text-emerald-600"
                  : agent.confidence >= 75
                  ? "text-amber-600"
                  : "text-red-600"
              )}
            >
              {agent.confidence}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all duration-700", agent.barColor)}
              style={{ width: `${agent.confidence}%` }}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-gray-50" />

      {/* Last Output */}
      <div className="px-5 py-3.5 flex-1">
        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium mb-2.5">Last Output</p>
        <ul className="space-y-2">
          {agent.output.map((item, i) => {
            const cfg = outputIconConfig[item.type];
            const ItemIcon = cfg.icon;
            return (
              <li key={i} className="flex items-start gap-2">
                <ItemIcon className={cn("w-3.5 h-3.5 shrink-0 mt-px", cfg.color)} />
                <span className="text-xs text-gray-600 leading-relaxed">{item.text}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-gray-400">
          <Activity className="w-3.5 h-3.5" />
          <span className="text-[11px]">{agent.duration} avg runtime</span>
        </div>
        <button
          onClick={() => onRun(agent.id)}
          disabled={isRunning}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
            isRunning
              ? "bg-blue-50 text-blue-500 cursor-not-allowed"
              : "bg-gray-900 text-white hover:bg-gray-700 active:scale-95"
          )}
        >
          {isRunning ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              Running…
            </>
          ) : (
            <>
              <Play className="w-3 h-3" fill="currentColor" />
              Run Now
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function AgentsView() {
  const [agents, setAgents] = useState<AgentDef[]>(INITIAL_AGENTS);
  const [testMode, setTestMode] = useState(false);

  function handleRun(agentId: string) {
    const target = agents.find((a) => a.id === agentId);
    if (!target || target.status === "running") return;

    const restoreStatus = target.status;

    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, status: "running" as AgentStatus } : a))
    );

    setTimeout(() => {
      setAgents((prev) =>
        prev.map((a) =>
          a.id !== agentId
            ? a
            : {
                ...a,
                status: restoreStatus,
                lastRun: "just now",
                ticketsProcessed: a.ticketsProcessed + Math.floor(Math.random() * 6 + 1),
                totalRuns: a.totalRuns + 1,
              }
        )
      );
    }, 2500);
  }

  const activeCount = agents.filter((a) => a.status === "active" || a.status === "running").length;
  const avgConfidence = Math.round(agents.reduce((sum, a) => sum + a.confidence, 0) / agents.length);
  const totalRuns = agents.reduce((sum, a) => sum + a.totalRuns, 0);

  return (
    <div className="p-8 space-y-6 max-w-6xl">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">AI Agent Center</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Autonomous agents processing your support data in real time
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-medium text-emerald-700">{activeCount} agents live</span>
          </div>
          <button
            onClick={() => setTestMode((t) => !t)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
              testMode
                ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-900"
            )}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {testMode ? "Back to Overview" : "Test Mode"}
          </button>
        </div>
      </div>

      {testMode ? (
        <AgentTestMode />
      ) : (
      <>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Deployed Agents", value: "4", icon: Bot, bg: "bg-indigo-50", color: "text-indigo-600" },
          { label: "Active Now", value: String(activeCount), icon: Activity, bg: "bg-emerald-50", color: "text-emerald-600" },
          { label: "Avg Confidence", value: `${avgConfidence}%`, icon: Zap, bg: "bg-amber-50", color: "text-amber-600" },
          { label: "Total Runs", value: totalRuns.toLocaleString(), icon: Server, bg: "bg-violet-50", color: "text-violet-600" },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3.5 flex items-center gap-3">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", bg)}>
              <Icon className={cn("w-4 h-4", color)} />
            </div>
            <div>
              <p className="text-[11px] text-gray-400 font-medium">{label}</p>
              <p className="text-lg font-bold text-gray-900 leading-tight">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Agent Cards */}
      <div className="grid grid-cols-2 gap-5">
        {agents.map((agent) => (
          <AgentCard key={agent.id} agent={agent} onRun={handleRun} />
        ))}
      </div>
      </>
      )}
    </div>
  );
}
