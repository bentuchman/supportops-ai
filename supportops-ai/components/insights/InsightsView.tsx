"use client";

import { useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Lightbulb,
  Bug,
  Sparkles,
  ThumbsUp,
  BookOpen,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  ChevronRight,
  Zap,
} from "lucide-react";
import { mockProductFeedback, mockKBGaps } from "@/lib/mock-data";
import { ProductFeedbackItem, KBGapSuggestion } from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

const feedbackTypeConfig = {
  feature_request: {
    label: "Feature Request",
    icon: Sparkles,
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    iconColor: "text-indigo-500",
    dotColor: "#6366f1",
  },
  bug: {
    label: "Bug Report",
    icon: Bug,
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    iconColor: "text-red-500",
    dotColor: "#ef4444",
  },
  pain_point: {
    label: "Pain Point",
    icon: Lightbulb,
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    iconColor: "text-amber-500",
    dotColor: "#f59e0b",
  },
  praise: {
    label: "Praise",
    icon: ThumbsUp,
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    iconColor: "text-emerald-500",
    dotColor: "#10b981",
  },
};

const priorityConfig = {
  critical: "bg-red-100 text-red-700",
  high: "bg-amber-100 text-amber-700",
  medium: "bg-blue-100 text-blue-700",
  low: "bg-gray-100 text-gray-600",
};

const kbStatusConfig = {
  new: { icon: Clock, label: "New", className: "text-gray-500 bg-gray-50 border-gray-200" },
  accepted: { icon: CheckCircle, label: "Accepted", className: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  dismissed: { icon: XCircle, label: "Dismissed", className: "text-red-500 bg-red-50 border-red-200" },
};

export default function InsightsView() {
  const [activeTab, setActiveTab] = useState<"feedback" | "kb">("feedback");
  const [selectedFeedback, setSelectedFeedback] = useState<ProductFeedbackItem | null>(
    mockProductFeedback[0]
  );
  const [kbStatuses, setKbStatuses] = useState<Record<string, KBGapSuggestion["status"]>>(
    Object.fromEntries(mockKBGaps.map((g) => [g.id, g.status]))
  );

  const pieData = Object.entries(
    mockProductFeedback.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + item.ticketCount;
      return acc;
    }, {} as Record<string, number>)
  ).map(([type, count]) => ({
    name: feedbackTypeConfig[type as keyof typeof feedbackTypeConfig].label,
    value: count,
    color: feedbackTypeConfig[type as keyof typeof feedbackTypeConfig].dotColor,
  }));

  const barData = mockProductFeedback
    .filter((f) => f.type !== "praise")
    .map((f) => ({ name: f.productArea, tickets: f.ticketCount }));

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Product Insights</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Extracted from {mockProductFeedback.reduce((s, f) => s + f.ticketCount, 0)} support tickets
          </p>
        </div>
        <button className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
          <Download className="w-4 h-4" />
          Export Report
        </button>
      </div>

      {/* Summary Tiles */}
      <div className="grid grid-cols-4 gap-4">
        {Object.entries(feedbackTypeConfig).map(([type, cfg]) => {
          const Icon = cfg.icon;
          const count = mockProductFeedback.filter((f) => f.type === type).length;
          const tickets = mockProductFeedback
            .filter((f) => f.type === type)
            .reduce((s, f) => s + f.ticketCount, 0);
          return (
            <div key={type} className={cn("rounded-xl border p-4", cfg.bg, cfg.border)}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className={cn("w-4 h-4", cfg.iconColor)} />
                <span className={cn("text-xs font-semibold", cfg.text)}>{cfg.label}</span>
              </div>
              <p className={cn("text-2xl font-bold", cfg.text)}>{count}</p>
              <p className="text-xs text-gray-500 mt-0.5">{tickets} tickets · last 30 days</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit">
        {(["feedback", "kb"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-1.5 text-sm font-medium rounded-md transition-colors",
              activeTab === tab
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            {tab === "feedback" ? "Product Feedback" : "KB Gap Suggestions"}
          </button>
        ))}
      </div>

      {activeTab === "feedback" && (
        <div className="grid grid-cols-3 gap-6">
          {/* Feedback List */}
          <div className="col-span-2 space-y-3">
            {mockProductFeedback.map((item) => {
              const cfg = feedbackTypeConfig[item.type];
              const Icon = cfg.icon;
              const isSelected = selectedFeedback?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedFeedback(item)}
                  className={cn(
                    "w-full text-left bg-white rounded-xl border shadow-sm p-5 hover:border-indigo-200 transition-all",
                    isSelected ? "border-indigo-300 ring-1 ring-indigo-200" : "border-gray-100"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5", cfg.bg)}>
                        <Icon className={cn("w-4 h-4", cfg.iconColor)} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded-md", cfg.bg, cfg.text)}>
                            {cfg.label}
                          </span>
                          <span className={cn("text-xs font-semibold px-1.5 py-0.5 rounded-md", priorityConfig[item.priority])}>
                            {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-gray-900 mb-1">{item.title}</h3>
                        <p className="text-xs text-gray-500 line-clamp-2">{item.description}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-xl font-bold text-gray-900">{item.ticketCount}</span>
                      <span className="text-xs text-gray-400">tickets</span>
                      <ChevronRight className={cn(
                        "w-4 h-4 mt-1 transition-colors",
                        isSelected ? "text-indigo-500" : "text-gray-300"
                      )} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-50 text-xs text-gray-400">
                    <span>{item.productArea}</span>
                    <span>·</span>
                    <span>{formatRelativeTime(item.createdAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Charts Sidebar */}
          <div className="space-y-5">
            {/* Pie */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Feedback Mix</h3>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#1e293b",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-xs text-gray-600">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                      {d.name}
                    </span>
                    <span className="font-semibold text-gray-900">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bar by product area */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">By Product Area</h3>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={barData} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                    width={70}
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
                  <Bar dataKey="tickets" fill="#6366f1" radius={[0, 4, 4, 0]} name="Tickets" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === "kb" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
            <Zap className="w-4 h-4 shrink-0" />
            <span>
              <strong>{mockKBGaps.filter((g) => kbStatuses[g.id] === "new").length} new gaps identified</strong> — these topics appear frequently in tickets but lack KB coverage.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {mockKBGaps.map((gap) => {
              const status = kbStatuses[gap.id];
              const sConfig = kbStatusConfig[status];
              const SIcon = sConfig.icon;
              return (
                <div key={gap.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 mt-0.5">
                        <BookOpen className="w-4 h-4 text-indigo-500" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900 mb-0.5">
                          {gap.suggestedTitle}
                        </h3>
                        <span className="text-xs text-gray-500">{gap.category} · {gap.ticketCount} tickets</span>
                      </div>
                    </div>
                    <span className={cn("flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full border", sConfig.className)}>
                      <SIcon className="w-3 h-3" />
                      {sConfig.label}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 leading-relaxed mb-4">{gap.gapDescription}</p>

                  <div className="bg-gray-50 rounded-lg px-3.5 py-3 mb-4">
                    <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Suggested Outline</p>
                    <ol className="space-y-1">
                      {gap.suggestedOutline.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                          <span className="text-gray-400 shrink-0 font-mono">{i + 1}.</span>
                          {item}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {status === "new" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setKbStatuses((s) => ({ ...s, [gap.id]: "accepted" }))}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Accept & Create
                      </button>
                      <button
                        onClick={() => setKbStatuses((s) => ({ ...s, [gap.id]: "dismissed" }))}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </div>
                  )}
                  {status === "accepted" && (
                    <div className="flex items-center gap-2 py-2 text-xs font-medium text-emerald-600">
                      <CheckCircle className="w-4 h-4" />
                      Accepted — ready to create
                    </div>
                  )}
                  {status === "dismissed" && (
                    <div className="flex items-center gap-2 py-2 text-xs font-medium text-gray-400">
                      <XCircle className="w-4 h-4" />
                      Dismissed
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
