"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Ticket,
  CheckCircle,
  Clock,
  Star,
  AlertTriangle,
  Zap,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import {
  mockDashboardStats,
  getTrendData,
  getCategoryStats,
  mockAnomalies,
  mockInsights,
} from "@/lib/mock-data";
import { cn, formatRelativeTime } from "@/lib/utils";

const CATEGORY_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#f59e0b",
  "#10b981", "#14b8a6", "#3b82f6", "#ef4444",
];

const severityConfig = {
  critical: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200", dot: "bg-red-500" },
  spike: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" },
  notable: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" },
};

export default function DashboardView() {
  const stats = mockDashboardStats;
  const trendData = getTrendData();
  const categoryStats = getCategoryStats().sort((a, b) => b.count - a.count).slice(0, 8);
  const latestInsight = mockInsights[0];

  const statCards = [
    {
      label: "Total Tickets",
      value: stats.totalTickets,
      delta: stats.ticketDelta,
      icon: Ticket,
      color: "text-indigo-500",
      bg: "bg-indigo-50",
    },
    {
      label: "Open / Pending",
      value: stats.openTickets,
      delta: null,
      icon: Clock,
      color: "text-amber-500",
      bg: "bg-amber-50",
    },
    {
      label: "Resolved This Week",
      value: stats.resolvedThisWeek,
      delta: stats.resolutionDelta,
      icon: CheckCircle,
      color: "text-emerald-500",
      bg: "bg-emerald-50",
    },
    {
      label: "Avg Response Time",
      value: `${stats.avgResponseHours}h`,
      delta: stats.responseDelta,
      icon: Clock,
      color: "text-sky-500",
      bg: "bg-sky-50",
      invertDelta: true,
    },
    {
      label: "CSAT Score",
      value: `${stats.csat}/5`,
      delta: stats.csatDelta,
      icon: Star,
      color: "text-violet-500",
      bg: "bg-violet-50",
    },
    {
      label: "AI Insights",
      value: stats.aiInsightsGenerated,
      delta: null,
      icon: Zap,
      color: "text-fuchsia-500",
      bg: "bg-fuchsia-50",
      suffix: "this week",
    },
  ];

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Support operations overview · Last 30 days
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live · Mock Data
        </span>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-3 gap-4 xl:grid-cols-6">
        {statCards.map(({ label, value, delta, icon: Icon, color, bg, invertDelta, suffix }) => {
          const isPositive = invertDelta ? (delta ?? 0) < 0 : (delta ?? 0) > 0;
          const isNeutral = delta === null;
          return (
            <div
              key={label}
              className="bg-white rounded-xl border border-gray-100 px-5 py-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-gray-500 font-medium">{label}</span>
                <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", bg)}>
                  <Icon className={cn("w-3.5 h-3.5", color)} />
                </div>
              </div>
              <p className="text-2xl font-semibold text-gray-900 tracking-tight">
                {value}
              </p>
              {suffix && <p className="text-xs text-gray-400 mt-0.5">{suffix}</p>}
              {!isNeutral && delta !== null && (
                <div className={cn(
                  "flex items-center gap-1 mt-1.5 text-xs font-medium",
                  isPositive ? "text-emerald-600" : "text-red-500"
                )}>
                  {isPositive
                    ? <TrendingUp className="w-3 h-3" />
                    : <TrendingDown className="w-3 h-3" />}
                  <span>{Math.abs(delta)}{typeof delta === "number" ? "%" : ""} vs last period</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-3 gap-6">
        {/* Ticket Volume Chart */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Ticket Volume</h2>
              <p className="text-xs text-gray-400 mt-0.5">Submitted vs resolved · 30 days</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                Submitted
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                Resolved
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trendData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                tickLine={false}
                axisLine={false}
                interval={4}
              />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "#1e293b",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
                labelFormatter={(v) => new Date(v).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
              />
              <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} fill="url(#colorCount)" name="Submitted" />
              <Area type="monotone" dataKey="resolved" stroke="#34d399" strokeWidth={2} fill="url(#colorResolved)" name="Resolved" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900">By Category</h2>
            <p className="text-xs text-gray-400 mt-0.5">Ticket distribution</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={categoryStats} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="category"
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                tickLine={false}
                axisLine={false}
                width={80}
                tickFormatter={(v: string) => v.split(" ")[0]}
              />
              <Tooltip
                contentStyle={{
                  background: "#1e293b",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Tickets">
                {categoryStats.map((_, index) => (
                  <Cell key={index} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row: Alerts + Latest Insight */}
      <div className="grid grid-cols-3 gap-6">
        {/* Anomaly Alerts */}
        <div className="col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Active Alerts</h2>
              <p className="text-xs text-gray-400 mt-0.5">Detected anomalies</p>
            </div>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="space-y-3">
            {mockAnomalies.map((alert) => {
              const cfg = severityConfig[alert.severity];
              return (
                <div
                  key={alert.id}
                  className={cn(
                    "rounded-lg border px-3.5 py-3",
                    cfg.bg, cfg.border
                  )}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", cfg.dot)} />
                    <span className={cn("text-xs font-semibold uppercase tracking-wide", cfg.text)}>
                      {alert.severity}
                    </span>
                    <span className="ml-auto text-xs text-gray-400">
                      {formatRelativeTime(alert.detectedAt)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed line-clamp-2">
                    {alert.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-1.5">
                    {alert.ticketCount} tickets · +{alert.changePercent}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Latest AI Insight */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Latest AI Insight</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {latestInsight.ticketsAnalyzed} tickets analyzed ·{" "}
                {formatRelativeTime(latestInsight.createdAt)}
              </p>
            </div>
            <Link
              href="/analysis"
              className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="bg-gray-50 rounded-lg px-4 py-3.5 mb-4">
            <p className="text-sm text-gray-700 leading-relaxed">
              {latestInsight.summary}
            </p>
          </div>
          <ul className="space-y-2">
            {latestInsight.keyPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-gray-600">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
