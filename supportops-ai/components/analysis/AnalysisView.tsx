"use client";

import { useState } from "react";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  BrainCircuit,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";
import {
  mockInsights,
  mockAnomalies,
  getCategoryStats,
  getTrendData,
} from "@/lib/mock-data";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";

const severityConfig = {
  critical: {
    bg: "bg-red-50", text: "text-red-700", border: "border-red-200",
    badge: "bg-red-100 text-red-700", dot: "bg-red-500",
  },
  spike: {
    bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200",
    badge: "bg-amber-100 text-amber-700", dot: "bg-amber-500",
  },
  notable: {
    bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200",
    badge: "bg-blue-100 text-blue-700", dot: "bg-blue-500",
  },
};

const insightTypeConfig = {
  daily_summary: { label: "Daily Digest", color: "bg-sky-100 text-sky-700" },
  weekly_summary: { label: "Weekly Summary", color: "bg-indigo-100 text-indigo-700" },
  product_feedback: { label: "Product Feedback", color: "bg-violet-100 text-violet-700" },
  kb_gap: { label: "KB Gap Report", color: "bg-amber-100 text-amber-700" },
};

export default function AnalysisView() {
  const [activeInsight, setActiveInsight] = useState(mockInsights[0]);
  const categoryStats = getCategoryStats();
  const trendData = getTrendData();

  const radarData = categoryStats.slice(0, 6).map((c) => ({
    category: c.category.split(" ")[0],
    volume: c.count,
    sentiment: c.sentiment,
  }));

  const weeklyTrend = trendData.filter((_, i) => i % 7 === 6 || i === trendData.length - 1).slice(-4);

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">AI Analysis</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Trend detection, anomaly alerts, and AI-generated insights
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100">
          <BrainCircuit className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-medium text-indigo-700">Powered by OpenAI</span>
        </div>
      </div>

      {/* Anomaly Alerts */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-gray-900">Anomaly Alerts</h2>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
            {mockAnomalies.length}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {mockAnomalies.map((alert) => {
            const cfg = severityConfig[alert.severity];
            return (
              <div key={alert.id} className={cn("rounded-xl border p-5", cfg.bg, cfg.border)}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("w-2 h-2 rounded-full", cfg.dot)} />
                    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", cfg.badge)}>
                      {alert.severity.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">{formatRelativeTime(alert.detectedAt)}</span>
                </div>
                <p className="text-xs font-semibold text-gray-800 mb-1.5">{alert.category}</p>
                <p className="text-xs text-gray-600 leading-relaxed mb-3">{alert.message}</p>
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{alert.changePercent}%
                  </span>
                  <span>{alert.ticketCount} tickets</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-3 gap-6">
        {/* Weekly Trend */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900">Weekly Volume Trend</h2>
            <p className="text-xs text-gray-400 mt-0.5">Tickets submitted per week · last 30 days</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={trendData} margin={{ top: 0, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                tickLine={false}
                axisLine={false}
                interval={6}
              />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "#1e293b",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
                labelFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#6366f1"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4, fill: "#6366f1" }}
                name="Submitted"
              />
              <Line
                type="monotone"
                dataKey="resolved"
                stroke="#34d399"
                strokeWidth={2}
                dot={false}
                strokeDasharray="4 3"
                name="Resolved"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Radar */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900">Category Health</h2>
            <p className="text-xs text-gray-400 mt-0.5">Volume & sentiment radar</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: "#94a3b8" }} />
              <Radar name="Volume" dataKey="volume" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} strokeWidth={2} />
              <Radar name="Sentiment" dataKey="sentiment" stroke="#34d399" fill="#34d399" fillOpacity={0.1} strokeWidth={1.5} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="flex items-center justify-center gap-4 mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />Volume
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />Sentiment
            </span>
          </div>
        </div>
      </div>

      {/* Category Change Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-gray-900">Category Trends</h2>
          <p className="text-xs text-gray-400 mt-0.5">Week-over-week change by category</p>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {getCategoryStats().map((cat) => {
            const isUp = cat.change > 0;
            return (
              <div key={cat.category} className="rounded-lg border border-gray-100 bg-gray-50/50 px-4 py-3">
                <p className="text-xs text-gray-500 mb-1 truncate">{cat.category}</p>
                <p className="text-xl font-semibold text-gray-900">{cat.count}</p>
                <div className={cn(
                  "flex items-center gap-1 mt-1 text-xs font-medium",
                  isUp ? "text-red-500" : "text-emerald-600"
                )}>
                  {isUp
                    ? <TrendingUp className="w-3 h-3" />
                    : <TrendingDown className="w-3 h-3" />}
                  {Math.abs(cat.change).toFixed(1)}% vs last week
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Insights Feed */}
      <div className="grid grid-cols-3 gap-6">
        {/* Insight List */}
        <div className="col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Insights Feed</h2>
            <p className="text-xs text-gray-400 mt-0.5">AI-generated summaries</p>
          </div>
          <div className="divide-y divide-gray-50">
            {mockInsights.map((insight) => {
              const tc = insightTypeConfig[insight.type];
              const isActive = activeInsight.id === insight.id;
              return (
                <button
                  key={insight.id}
                  onClick={() => setActiveInsight(insight)}
                  className={cn(
                    "w-full text-left px-5 py-4 hover:bg-gray-50 transition-colors",
                    isActive && "bg-indigo-50/60"
                  )}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", tc.color)}>
                      {tc.label}
                    </span>
                  </div>
                  <p className={cn(
                    "text-sm font-medium line-clamp-1",
                    isActive ? "text-indigo-700" : "text-gray-800"
                  )}>
                    {insight.title}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {insight.ticketsAnalyzed} tickets
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(insight.createdAt)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Insight */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-start justify-between mb-5">
            <div>
              <span className={cn(
                "text-xs font-medium px-2 py-0.5 rounded-full",
                insightTypeConfig[activeInsight.type].color
              )}>
                {insightTypeConfig[activeInsight.type].label}
              </span>
              <h2 className="text-base font-semibold text-gray-900 mt-2">{activeInsight.title}</h2>
              <p className="text-xs text-gray-400 mt-1">
                {formatDate(activeInsight.periodStart)} – {formatDate(activeInsight.periodEnd)} ·{" "}
                {activeInsight.ticketsAnalyzed} tickets analyzed
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-50/50 to-violet-50/30 rounded-lg border border-indigo-100/60 px-5 py-4 mb-5">
            <div className="flex items-center gap-2 mb-2.5">
              <BrainCircuit className="w-4 h-4 text-indigo-500" />
              <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">AI Summary</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{activeInsight.summary}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Key Findings</h3>
            <ul className="space-y-2.5">
              {activeInsight.keyPoints.map((point, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
