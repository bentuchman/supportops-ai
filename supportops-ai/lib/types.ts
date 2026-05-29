export type TicketStatus = "open" | "pending" | "solved" | "closed";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketSentiment = "positive" | "neutral" | "negative";
export type TicketType =
  | "bug_report"
  | "feature_request"
  | "how_to"
  | "complaint"
  | "praise"
  | "billing"
  | "account";
export type TicketCategory =
  | "Billing & Payments"
  | "Bug Reports"
  | "Feature Requests"
  | "Onboarding"
  | "Account Management"
  | "Integration Issues"
  | "Performance"
  | "Data & Exports";

export interface Ticket {
  id: string;
  subject: string;
  body: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  subcategory: string;
  ticketType: TicketType;
  productArea: string;
  sentiment: TicketSentiment;
  urgency: TicketPriority;
  confidence: number;
  customerEmail: string;
  customerName: string;
  agentEmail: string;
  agentName: string;
  createdAt: string;
  resolvedAt: string | null;
  responseTimeHours: number | null;
}

export interface TrendPoint {
  date: string;
  count: number;
  resolved: number;
}

export interface CategoryStat {
  category: TicketCategory;
  count: number;
  change: number;
  sentiment: number;
}

export interface AnomalyAlert {
  id: string;
  category: TicketCategory;
  severity: "notable" | "spike" | "critical";
  message: string;
  ticketCount: number;
  changePercent: number;
  detectedAt: string;
}

export interface AIInsight {
  id: string;
  type: "daily_summary" | "weekly_summary" | "product_feedback" | "kb_gap";
  title: string;
  summary: string;
  keyPoints: string[];
  periodStart: string;
  periodEnd: string;
  ticketsAnalyzed: number;
  createdAt: string;
}

export interface KBGapSuggestion {
  id: string;
  gapDescription: string;
  suggestedTitle: string;
  suggestedOutline: string[];
  ticketCount: number;
  category: TicketCategory;
  status: "new" | "accepted" | "dismissed";
  createdAt: string;
}

export interface ProductFeedbackItem {
  id: string;
  type: "feature_request" | "bug" | "pain_point" | "praise";
  title: string;
  description: string;
  productArea: string;
  ticketCount: number;
  sentiment: TicketSentiment;
  priority: "low" | "medium" | "high" | "critical";
  createdAt: string;
  ticketIds: string[];
}

export interface EscalationRecommendation {
  shouldEscalate: boolean;
  reason: string;
  escalateTo: string | null;
}

export interface TicketAnalysis {
  summary: string;
  category: TicketCategory | "Other";
  priority: TicketPriority;
  sentiment: TicketSentiment;
  escalation: EscalationRecommendation;
  suggestedResponse: string;
  confidence: number;
}

export interface EscalationAgentOutput {
  shouldEscalate: boolean;
  severity: "low" | "medium" | "high" | "critical";
  reason: string;
  escalateTo: string | null;
  riskFactors: string[];
  suggestedActions: string[];
  confidence: number;
}

export interface ProductBugSignal {
  title: string;
  description: string;
}

export interface ProductFeatureRequest {
  title: string;
  description: string;
}

export interface ProductPainPoint {
  title: string;
  description: string;
}

export interface ProductOpportunity {
  title: string;
  description: string;
}

export interface ProductFeedbackAgentOutput {
  bugs: ProductBugSignal[];
  featureRequests: ProductFeatureRequest[];
  painPoints: ProductPainPoint[];
  opportunities: ProductOpportunity[];
  productArea: string;
  priority: "low" | "medium" | "high" | "critical";
  themes: string[];
  pmSummary: string;
  confidence: number;
}

export interface KBAgentOutput {
  hasGap: boolean;
  gapSummary: string;
  suggestedArticleTitle: string;
  suggestedOutline: string[];
  relatedTopics: string[];
  searchKeywords: string[];
  confidence: number;
}

// ─── KB / RAG types ──────────────────────────────────────────────────────────
export interface KBArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createdAt: string;
}

export interface KBSearchResult extends KBArticle {
  similarity: number;
}

export type SearchConfidence = "exact" | "related" | "none";

export interface KBSearchResponse {
  confidence: SearchConfidence;
  exactMatches: KBSearchResult[];
  relatedMatches: KBSearchResult[];
  suggestGeneration: boolean;
  suggestedTitle: string;
  source: "vector" | "keyword";
}

export type InsightTrend = "rising" | "stable" | "falling";
export type InsightImpact = "low" | "medium" | "high" | "critical";

export interface AggregatedPainPoint {
  id: string;
  title: string;
  description: string;
  count: number;
  trend: InsightTrend;
  trendPercent: number;
  productArea: string;
}

export interface AggregatedFeatureRequest {
  id: string;
  title: string;
  description: string;
  count: number;
  priorityScore: number;
  productArea: string;
}

export interface TrendingIssue {
  id: string;
  title: string;
  description: string;
  growthPercent: number;
  ticketCount: number;
  productArea: string;
  severity: "critical" | "high" | "medium";
}

export interface InsightOpportunity {
  id: string;
  title: string;
  description: string;
  businessImpact: InsightImpact;
  userImpact: InsightImpact;
  signalCount: number;
  relatedAreas: string[];
}

export interface ProductInsights {
  painPoints: AggregatedPainPoint[];
  featureRequests: AggregatedFeatureRequest[];
  trendingIssues: TrendingIssue[];
  opportunities: InsightOpportunity[];
  executiveSummary: string | null;
  ticketsAnalyzed: number;
  periodLabel: string;
}

export interface DashboardStats {
  totalTickets: number;
  openTickets: number;
  resolvedThisWeek: number;
  avgResponseHours: number;
  csat: number;
  aiInsightsGenerated: number;
  ticketDelta: number;
  resolutionDelta: number;
  responseDelta: number;
  csatDelta: number;
}
