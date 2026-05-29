import { Ticket } from "@/lib/types";

export interface VolumePoint {
  day: string;       // "MMM D" format for display
  isoDay: string;    // "YYYY-MM-DD"
  submitted: number;
  resolved: number;
}

export interface CategoryPoint {
  category: string;
  count: number;
  pct: number;
}

export interface SentimentPoint {
  day: string;
  positive: number;
  neutral: number;
  negative: number;
}

export interface FRPoint {
  day: string;
  count: number;
  cumulative: number;
}

export interface EscalationPoint {
  day: string;
  total: number;
  escalated: number;
  rate: number;  // 0–100
}

export interface AnalyticsData {
  period: 7 | 30;
  ticketCount: number;
  volumeOverTime: VolumePoint[];
  topIssues: CategoryPoint[];
  sentimentTrend: SentimentPoint[];
  frVelocity: FRPoint[];
  escalationTrend: EscalationPoint[];
  summary: {
    topCategory: string;
    negativeRate: number;
    frRate: number;
    escalationRate: number;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isoDay(date: Date): string {
  return date.toISOString().split("T")[0];
}

function displayDay(isoDate: string): string {
  const d = new Date(isoDate + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function dayRange(days: number): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push(isoDay(d));
  }
  return result;
}

function cutoff(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ─── Main aggregation ─────────────────────────────────────────────────────────

export function computeAnalytics(tickets: Ticket[], period: 7 | 30): AnalyticsData {
  const since = cutoff(period);
  const filtered = tickets.filter((t) => new Date(t.createdAt) >= since);
  const days = dayRange(period);

  // Bucket tickets by ISO day
  const byDay = new Map<string, Ticket[]>();
  days.forEach((d) => byDay.set(d, []));
  for (const t of filtered) {
    const d = isoDay(new Date(t.createdAt));
    if (byDay.has(d)) byDay.get(d)!.push(t);
  }

  // ── Volume over time ──────────────────────────────────────────────────────
  const volumeOverTime: VolumePoint[] = days.map((d) => {
    const dayTickets = byDay.get(d) ?? [];
    return {
      isoDay: d,
      day: displayDay(d),
      submitted: dayTickets.length,
      resolved: dayTickets.filter((t) => t.status === "solved" || t.status === "closed").length,
    };
  });

  // ── Top issues by category ─────────────────────────────────────────────────
  const catCounts = new Map<string, number>();
  for (const t of filtered) {
    catCounts.set(t.category, (catCounts.get(t.category) ?? 0) + 1);
  }
  const topIssues: CategoryPoint[] = [...catCounts.entries()]
    .map(([category, count]) => ({
      category,
      count,
      pct: filtered.length > 0 ? Math.round((count / filtered.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // ── Sentiment trend ────────────────────────────────────────────────────────
  const sentimentTrend: SentimentPoint[] = days.map((d) => {
    const dayTickets = byDay.get(d) ?? [];
    return {
      day: displayDay(d),
      positive: dayTickets.filter((t) => t.sentiment === "positive").length,
      neutral: dayTickets.filter((t) => t.sentiment === "neutral").length,
      negative: dayTickets.filter((t) => t.sentiment === "negative").length,
    };
  });

  // ── Feature request velocity ───────────────────────────────────────────────
  let cum = 0;
  const frVelocity: FRPoint[] = days.map((d) => {
    const count = (byDay.get(d) ?? []).filter((t) => t.ticketType === "feature_request").length;
    cum += count;
    return { day: displayDay(d), count, cumulative: cum };
  });

  // ── Escalation trend (proxy: urgent priority) ──────────────────────────────
  const escalationTrend: EscalationPoint[] = days.map((d) => {
    const dayTickets = byDay.get(d) ?? [];
    const escalated = dayTickets.filter(
      (t) => t.priority === "urgent" || t.urgency === "urgent"
    ).length;
    return {
      day: displayDay(d),
      total: dayTickets.length,
      escalated,
      rate: dayTickets.length > 0 ? Math.round((escalated / dayTickets.length) * 100) : 0,
    };
  });

  // ── Summary ────────────────────────────────────────────────────────────────
  const totalTickets = filtered.length;
  const topCategory = topIssues[0]?.category ?? "—";
  const negativeCount = filtered.filter((t) => t.sentiment === "negative").length;
  const frCount = filtered.filter((t) => t.ticketType === "feature_request").length;
  const escalatedCount = filtered.filter((t) => t.priority === "urgent").length;

  return {
    period,
    ticketCount: totalTickets,
    volumeOverTime,
    topIssues,
    sentimentTrend,
    frVelocity,
    escalationTrend,
    summary: {
      topCategory,
      negativeRate: totalTickets > 0 ? Math.round((negativeCount / totalTickets) * 100) : 0,
      frRate: totalTickets > 0 ? Math.round((frCount / totalTickets) * 100) : 0,
      escalationRate: totalTickets > 0 ? Math.round((escalatedCount / totalTickets) * 100) : 0,
    },
  };
}
