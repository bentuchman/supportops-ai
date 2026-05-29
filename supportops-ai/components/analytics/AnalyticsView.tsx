"use client";

import { useState, useEffect } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { TrendingUp, Ticket, Heart, Zap, AlertTriangle, Loader2 } from "lucide-react";
import { AnalyticsData } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const CATEGORY_COLORS = ["#6366f1","#8b5cf6","#ec4899","#f59e0b","#10b981","#14b8a6","#3b82f6","#ef4444"];

function ChartCard({ title, icon: Icon, color, children }: {
  title: string; icon: React.ElementType; color: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon className={cn("w-4 h-4", color)} />
        <h3 className="text-sm font-semibold text-[#ededed]">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function DarkTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1a1a1a] border border-[#333] rounded-lg shadow-2xl px-3 py-2 text-xs">
      <p className="text-[#666] mb-1 font-medium">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-semibold">
          {p.name}: {p.value}{p.dataKey === "rate" ? "%" : ""}
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsView() {
  const [period, setPeriod] = useState<7 | 30>(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?period=${period}`).then((r) => r.json()).then(setData).finally(() => setLoading(false));
  }, [period]);

  return (
    <div className="p-8 space-y-6 max-w-[1280px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Analytics</h1>
          <p className="text-sm text-[#888] mt-0.5">Historical trends from your support ticket data</p>
        </div>
        <div className="flex items-center bg-[#111111] border border-[#2a2a2a] rounded-lg p-0.5">
          {([7, 30] as const).map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={cn("px-4 py-1.5 text-xs font-semibold rounded-md transition-all",
                period === p ? "bg-[#222] text-[#ededed]" : "text-[#666] hover:text-[#aaa]")}>
              {p === 7 ? "Last 7 days" : "Last 30 days"}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <div className="space-y-4 lg:space-y-5">
          {/* Summary strip skeleton */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-[#111111] rounded-xl border border-[#1e1e1e] px-4 py-3.5 flex items-center gap-3">
                <div className="w-9 h-9 bg-[#1a1a1a] rounded-lg shrink-0" />
                <div className="flex-1 space-y-2"><div className="h-2.5 bg-[#1a1a1a] rounded w-3/4" /><div className="h-5 bg-[#1a1a1a] rounded w-1/2" /></div>
              </div>
            ))}
          </div>
          {/* Chart pairs */}
          {[0,1].map((row) => (
            <div key={row} className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="bg-[#111111] rounded-xl border border-[#1e1e1e] p-5">
                  <div className="h-4 w-32 bg-[#1a1a1a] rounded mb-5" />
                  <div className="h-[200px] bg-[#1a1a1a] rounded-xl" />
                </div>
              ))}
            </div>
          ))}
          {/* Escalation */}
          <div className="bg-[#111111] rounded-xl border border-[#1e1e1e] p-5 animate-pulse">
            <div className="h-4 w-40 bg-[#1a1a1a] rounded mb-5" />
            <div className="h-[160px] bg-[#1a1a1a] rounded-xl" />
          </div>
        </div>
      ) : data.ticketCount === 0 ? (
        <div className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-16 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center mb-4">
            <Zap className="w-6 h-6 text-[#333]" />
          </div>
          <p className="text-sm font-semibold text-[#666] mb-1.5">No tickets in this period</p>
          <p className="text-xs text-[#444] mb-5 max-w-xs leading-relaxed">
            {period === 7 ? "No tickets found in the last 7 days. Try switching to Last 30 days." : "Analyze some tickets or connect Zendesk to generate analytics data."}
          </p>
          <div className="flex items-center gap-2">
            {period === 7 && (
              <button onClick={() => setPeriod(30)} className="px-3 py-1.5 text-xs font-semibold bg-white/[0.04] text-[#888] border border-[#2a2a2a] rounded-lg hover:bg-white/[0.06] transition-colors">
                Switch to 30 days
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Summary strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Tickets Analyzed", value: data.ticketCount, icon: Ticket, color: "text-indigo-400", ring: "bg-indigo-500/10" },
              { label: "Top Category", value: data.summary.topCategory.split(" ")[0], icon: TrendingUp, color: "text-amber-400", ring: "bg-amber-500/10" },
              { label: "Negative Sentiment", value: `${data.summary.negativeRate}%`, icon: Heart, color: "text-red-400", ring: "bg-red-500/10" },
              { label: "Escalation Rate", value: `${data.summary.escalationRate}%`, icon: AlertTriangle, color: "text-orange-400", ring: "bg-orange-500/10" },
            ].map(({ label, value, icon: Icon, color, ring }) => (
              <div key={label} className="bg-[#111111] rounded-xl border border-[#2a2a2a] px-4 py-3.5 flex items-center gap-3">
                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", ring)}>
                  <Icon className={cn("w-4 h-4", color)} />
                </div>
                <div>
                  <p className="text-[11px] text-[#888] font-medium">{label}</p>
                  <p className="text-lg font-bold text-[#ededed] leading-tight">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
            <ChartCard title="Ticket Volume" icon={Ticket} color="text-indigo-400">
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={data.volumeOverTime} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="vol-sub" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="vol-res" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} interval={period === 7 ? 0 : 4} />
                  <YAxis tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<DarkTooltip />} />
                  <Area name="Submitted" type="monotone" dataKey="submitted" stroke="#6366f1" strokeWidth={1.5} fill="url(#vol-sub)" dot={false} />
                  <Area name="Resolved" type="monotone" dataKey="resolved" stroke="#34d399" strokeWidth={1.5} fill="url(#vol-res)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Sentiment Trend" icon={Heart} color="text-pink-400">
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={data.sentimentTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="snt-pos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="snt-neg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} interval={period === 7 ? 0 : 4} />
                  <YAxis tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<DarkTooltip />} />
                  <Area name="Positive" type="monotone" dataKey="positive" stroke="#10b981" strokeWidth={1.5} fill="url(#snt-pos)" dot={false} stackId="s" />
                  <Area name="Neutral" type="monotone" dataKey="neutral" stroke="#555" strokeWidth={1.5} fill="none" dot={false} stackId="s" />
                  <Area name="Negative" type="monotone" dataKey="negative" stroke="#ef4444" strokeWidth={1.5} fill="url(#snt-neg)" dot={false} stackId="s" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
            <ChartCard title="Top Issue Categories" icon={TrendingUp} color="text-amber-400">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data.topIssues} margin={{ top: 4, right: 4, left: -10, bottom: 0 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 10, fill: "#888" }} tickLine={false} axisLine={false} width={90} />
                  <Tooltip content={<DarkTooltip />} />
                  <Bar name="Tickets" dataKey="count" radius={[0, 4, 4, 0]}>
                    {data.topIssues.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} opacity={0.8} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Feature Request Velocity" icon={Zap} color="text-violet-400">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={data.frVelocity} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} interval={period === 7 ? 0 : 4} />
                  <YAxis tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<DarkTooltip />} />
                  <Line name="Daily FRs" type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: "#8b5cf6", r: 3 }} />
                  <Line name="Cumulative" type="monotone" dataKey="cumulative" stroke="#4c3a6e" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Escalation */}
          <ChartCard title="Escalation Rate Trend" icon={AlertTriangle} color="text-red-400">
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={data.escalationTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} interval={period === 7 ? 0 : 4} />
                <YAxis tick={{ fontSize: 10, fill: "#555" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip content={<DarkTooltip />} />
                <Line name="Escalation rate" type="monotone" dataKey="rate" stroke="#f97316" strokeWidth={2} dot={{ fill: "#f97316", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </>
      )}
    </div>
  );
}
