"use client";

import { useState, useEffect } from "react";
import {
  BookOpen, Search, Sparkles, Loader2, CheckCircle2,
  AlertTriangle, Tag, RefreshCw, FileText, X,
  XCircle, ArrowRight, Database,
} from "lucide-react";
import { KBArticle, KBSearchResult, KBSearchResponse } from "@/lib/types";
import { KB_SEED_ARTICLES } from "@/lib/kb-articles";
import { cn } from "@/lib/utils";

// ─── Category badge ───────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  Authentication: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  API: "bg-violet-500/10 text-violet-400 border-violet-500/20",
  "Data Export": "bg-teal-500/10 text-teal-400 border-teal-500/20",
  Integrations: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Billing: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Onboarding: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Dashboard: "bg-sky-500/10 text-sky-400 border-sky-100",
  Performance: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  Reports: "bg-pink-500/10 text-pink-400 border-pink-100",
  "Account Management": "bg-gray-100 text-[#cccccc] border-[#333333]",
};

function CategoryBadge({ cat }: { cat: string }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border", CATEGORY_COLORS[cat] ?? "bg-gray-100 text-[#aaaaaa] border-[#333333]")}>
      {cat}
    </span>
  );
}

// ─── Article card ─────────────────────────────────────────────────────────────

function ArticleCard({
  article,
  similarity,
  isRelated = false,
  onExpand,
}: {
  article: KBArticle | KBSearchResult;
  similarity?: number;
  isRelated?: boolean;
  onExpand: (a: KBArticle) => void;
}) {
  const preview = article.content.split("\n").filter(Boolean)[0] ?? "";
  return (
    <div
      className={cn(
        "bg-[#111111] rounded-xl border shadow-sm p-4 flex flex-col gap-2.5 cursor-pointer transition-all",
        isRelated
          ? "border-amber-500/20 opacity-70 hover:opacity-100 hover:border-amber-200"
          : "border-[#2a2a2a] hover:border-indigo-200 hover:shadow-md"
      )}
      onClick={() => onExpand(article)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
          <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        {similarity !== undefined && (
          <span className={cn(
            "text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0",
            similarity >= 0.78
              ? "bg-emerald-500/10 text-emerald-400"
              : similarity >= 0.60
              ? "bg-amber-500/10 text-amber-400"
              : "bg-gray-100 text-[#888888]"
          )}>
            {Math.round(similarity * 100)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-xs font-semibold text-[#ededed] leading-snug mb-1.5">{article.title}</p>
        <p className="text-[11px] text-[#888888] leading-relaxed line-clamp-2">{preview}</p>
      </div>
      <div className="flex flex-wrap gap-1.5 pt-0.5">
        <CategoryBadge cat={article.category} />
        {article.tags.slice(0, 2).map((t) => (
          <span key={t} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-[#666666] bg-[#0d0d0d] border border-[#2a2a2a]">
            <Tag className="w-2.5 h-2.5" />{t}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Article modal ────────────────────────────────────────────────────────────

function ArticleModal({ article, onClose }: { article: KBArticle; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#111111] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#2a2a2a]">
          <div>
            <CategoryBadge cat={article.category} />
            <h2 className="text-base font-semibold text-[#ededed] mt-2">{article.title}</h2>
          </div>
          <button onClick={onClose} className="text-[#666666] hover:text-[#aaaaaa] ml-4 mt-0.5">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-4 overflow-y-auto">
          {article.content.split("\n\n").map((para, i) => (
            <p key={i} className="text-sm text-[#cccccc] leading-relaxed mb-3 last:mb-0">{para}</p>
          ))}
        </div>
        <div className="px-6 py-3 border-t border-[#1e1e1e] flex flex-wrap gap-1.5">
          {article.tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-[#666666] bg-[#0d0d0d] border border-[#2a2a2a]">
              <Tag className="w-2.5 h-2.5" />{t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function KBView() {
  const [articles, setArticles] = useState<KBArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [expandedArticle, setExpandedArticle] = useState<KBArticle | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<KBSearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Generate state
  const [generateTitle, setGenerateTitle] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<{
    title: string; content: string; category: string; tags: string[]; id: string | null; saved: boolean;
  } | null>(null);

  // Seed state
  const [seeding, setSeeding] = useState(false);
  const [seedStatus, setSeedStatus] = useState<string | null>(null);

  // ── Load article library ──────────────────────────────────────────────────
  function loadArticles() {
    setLoading(true);
    fetch("/api/kb/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "documentation guide setup billing api export auth", limit: 50 }),
    })
      .then((r) => r.json())
      .then((d: KBSearchResponse) => {
        const all = [...(d.exactMatches ?? []), ...(d.relatedMatches ?? [])];
        if (all.length > 0) {
          setArticles(all);
        } else {
          setArticles(KB_SEED_ARTICLES.map((a, i) => ({
            id: `preview-${i}`, title: a.title, content: a.content,
            category: a.category, tags: a.tags, createdAt: new Date().toISOString(),
          })));
        }
      })
      .catch(() => {
        setArticles(KB_SEED_ARTICLES.map((a, i) => ({
          id: `preview-${i}`, title: a.title, content: a.content,
          category: a.category, tags: a.tags, createdAt: new Date().toISOString(),
        })));
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadArticles(); }, []);

  // ── Semantic search ───────────────────────────────────────────────────────
  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim().length < 3) return;
    setIsSearching(true);
    setSearchResults(null);
    setGenerated(null);
    try {
      const res = await fetch("/api/kb/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery.trim(), limit: 5 }),
      });
      const data: KBSearchResponse = await res.json();
      setSearchResults(data);
      // Pre-fill generate title with the suggestion
      if (data.suggestGeneration) {
        setGenerateTitle(data.suggestedTitle ?? searchQuery.trim());
      }
    } finally {
      setIsSearching(false);
    }
  }

  function clearSearch() {
    setSearchQuery("");
    setSearchResults(null);
    setGenerated(null);
    setGenerateTitle("");
  }

  // ── Generate + save ───────────────────────────────────────────────────────
  async function handleGenerate() {
    if (generateTitle.trim().length < 3) return;
    setGenerating(true);
    setGenerated(null);
    try {
      const relatedTitles = [
        ...(searchResults?.relatedMatches ?? []).map((r) => r.title),
        ...(searchResults?.exactMatches ?? []).map((r) => r.title),
      ].slice(0, 3);

      const res = await fetch("/api/kb/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: generateTitle.trim(),
          description: searchQuery.trim() !== generateTitle.trim() ? `User searched for: ${searchQuery}` : undefined,
          relatedArticles: relatedTitles,
        }),
      });
      const data = await res.json();
      if (data.content) {
        setGenerated(data);
        // Add to local article list if saved
        if (data.saved && data.id) {
          const newArticle: KBArticle = {
            id: data.id, title: data.title, content: data.content,
            category: data.category ?? "General", tags: data.tags ?? [],
            createdAt: new Date().toISOString(),
          };
          setArticles((prev) => [newArticle, ...prev]);
        }
      }
    } finally {
      setGenerating(false);
    }
  }

  // ── Seed KB ───────────────────────────────────────────────────────────────
  async function handleSeed() {
    setSeeding(true);
    setSeedStatus(null);
    try {
      const res = await fetch("/api/kb/seed", { method: "POST" });
      const data = await res.json();
      setSeedStatus(data.message ?? `Seeded ${data.seeded} of ${data.total} articles.`);
      loadArticles();
    } catch {
      setSeedStatus("Seed failed — check Supabase configuration.");
    } finally {
      setSeeding(false);
    }
  }

  const categories = ["All", ...Array.from(new Set(articles.map((a) => a.category))).sort()];
  const filtered = activeCategory === "All" ? articles : articles.filter((a) => a.category === activeCategory);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 lg:space-y-6 max-w-[1440px]">
      {expandedArticle && (
        <ArticleModal article={expandedArticle} onClose={() => setExpandedArticle(null)} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#ededed]">Knowledge Base</h1>
          <p className="text-sm text-[#888888] mt-0.5">
            {articles.length} articles · RAG-powered semantic search
          </p>
        </div>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#333333] rounded-lg hover:bg-white/[0.04] text-[#aaaaaa] disabled:opacity-50 transition-colors"
        >
          {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          Seed articles to Supabase
        </button>
      </div>

      {seedStatus && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2.5 text-xs text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {seedStatus}
        </div>
      )}

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="flex-1 flex items-center gap-2 bg-[#111111] border border-[#333333] rounded-xl px-4 py-2.5 focus-within:border-indigo-300 transition-colors">
          <Search className="w-4 h-4 text-[#666666] shrink-0" />
          <input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!e.target.value) clearSearch();
            }}
            placeholder="Search — e.g. 'Microsoft Azure AD login', 'rate limit 429', 'export not working'…"
            className="flex-1 text-sm text-[#cccccc] placeholder:text-[#666666] outline-none bg-transparent"
          />
          {searchQuery && (
            <button type="button" onClick={clearSearch}>
              <X className="w-3.5 h-3.5 text-[#666666] hover:text-[#aaaaaa]" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isSearching || searchQuery.trim().length < 3}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
        </button>
      </form>

      {/* ── Search results (confidence-aware) ─────────────────────────────── */}
      {searchResults && (
        <div className="space-y-4">

          {/* EXACT: articles found */}
          {searchResults.confidence === "exact" && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <p className="text-sm font-semibold text-emerald-400">
                  {searchResults.exactMatches.length} article{searchResults.exactMatches.length > 1 ? "s" : ""} found for &ldquo;{searchQuery}&rdquo;
                </p>
                <span className="text-xs text-[#666666]">
                  {searchResults.source === "vector" ? "· vector search" : "· keyword match"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {searchResults.exactMatches.map((r) => (
                  <ArticleCard key={r.id} article={r} similarity={r.similarity} onExpand={setExpandedArticle} />
                ))}
              </div>
            </div>
          )}

          {/* RELATED or NONE: no exact match */}
          {searchResults.confidence !== "exact" && (
            <>
              {/* No-match banner */}
              <div className={cn(
                "rounded-xl border px-5 py-4 flex items-start gap-3",
                searchResults.confidence === "none"
                  ? "bg-gray-50 border-[#333333]"
                  : "bg-amber-500/10 border-amber-200"
              )}>
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                  searchResults.confidence === "none" ? "bg-white/[0.06]" : "bg-amber-100"
                )}>
                  {searchResults.confidence === "none"
                    ? <XCircle className="w-4 h-4 text-[#666666]" />
                    : <AlertTriangle className="w-4 h-4 text-amber-500" />
                  }
                </div>
                <div className="flex-1">
                  <p className={cn(
                    "text-sm font-semibold",
                    searchResults.confidence === "none" ? "text-[#cccccc]" : "text-amber-800"
                  )}>
                    No exact article found for &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className={cn(
                    "text-xs mt-0.5",
                    searchResults.confidence === "none" ? "text-[#888888]" : "text-amber-400"
                  )}>
                    {searchResults.confidence === "related"
                      ? "The articles below cover related topics but don't directly address this."
                      : "No articles in the knowledge base match this topic."}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setGenerateTitle(searchResults.suggestedTitle);
                    document.getElementById("generate-section")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#111111] border border-[#333333] rounded-lg hover:bg-white/[0.04] text-[#cccccc] transition-colors shrink-0"
                >
                  Generate article <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {/* Related articles (dimmed) */}
              {searchResults.relatedMatches.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#666666] uppercase tracking-wide mb-3">
                    Related articles · partial match only
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {searchResults.relatedMatches.map((r) => (
                      <ArticleCard key={r.id} article={r} similarity={r.similarity} isRelated onExpand={setExpandedArticle} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Generate section (shown when no exact match) */}
          {searchResults.suggestGeneration && (
            <div id="generate-section" className="bg-[#111111] border border-dashed border-violet-300 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-violet-400" />
                <p className="text-sm font-semibold text-[#ededed]">Generate missing article</p>
                <span className="text-[11px] text-[#666666] bg-[#0d0d0d] border border-[#2a2a2a] px-2 py-0.5 rounded-full">GPT-4o mini</span>
              </div>
              <div className="flex gap-2">
                <input
                  value={generateTitle}
                  onChange={(e) => setGenerateTitle(e.target.value)}
                  placeholder="Article title…"
                  className="flex-1 text-sm text-[#cccccc] bg-[#0d0d0d] border border-[#333333] rounded-lg px-3 py-2 placeholder:text-[#666666] focus:outline-none focus:border-violet-300 transition-colors"
                />
                <button
                  onClick={handleGenerate}
                  disabled={generating || generateTitle.trim().length < 3}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate & Save
                </button>
              </div>

              {/* Generated article result */}
              {generated && (
                <div className="mt-4 space-y-3">
                  {/* Save status */}
                  <div className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium",
                    generated.saved
                      ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                  )}>
                    {generated.saved
                      ? <><Database className="w-3.5 h-3.5" /> Article saved to Knowledge Base · future searches will find it</>
                      : <><AlertTriangle className="w-3.5 h-3.5" /> Article generated but not saved (Supabase not configured) · configure Supabase to enable re-indexing</>
                    }
                  </div>

                  {/* Article preview */}
                  <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl px-5 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <FileText className="w-4 h-4 text-violet-400" />
                      <p className="text-sm font-semibold text-violet-300">{generated.title}</p>
                      <div className="ml-auto flex items-center gap-1.5">
                        <CategoryBadge cat={generated.category} />
                      </div>
                    </div>
                    {generated.content.split("\n\n").map((para, i) => (
                      <p key={i} className="text-sm text-violet-300 leading-relaxed mb-2 last:mb-0">{para}</p>
                    ))}
                    {generated.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-violet-200">
                        {generated.tags.map((t) => (
                          <span key={t} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-violet-500 bg-violet-100">
                            <Tag className="w-2.5 h-2.5" />{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Article library ────────────────────────────────────────────────── */}
      {!searchResults && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-medium border transition-all",
                  activeCategory === cat
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-[#111111] text-[#888888] border-[#333333] hover:border-gray-300 hover:text-[#cccccc]"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="bg-[#111111] rounded-xl border border-[#1e1e1e] p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-7 h-7 bg-[#1a1a1a] rounded-lg" />
                  </div>
                  <div className="h-3 bg-[#1a1a1a] rounded w-4/5 mb-2" />
                  <div className="h-2.5 bg-[#1a1a1a] rounded w-full mb-1.5" />
                  <div className="h-2.5 bg-[#1a1a1a] rounded w-3/4 mb-4" />
                  <div className="flex gap-1.5">
                    <div className="h-4 w-20 bg-[#1a1a1a] rounded-full" />
                    <div className="h-4 w-14 bg-[#1a1a1a] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6 text-[#333]" />
              </div>
              <p className="text-sm font-semibold text-[#666] mb-1.5">
                {activeCategory === "All" ? "Knowledge base is empty" : `No articles in ${activeCategory}`}
              </p>
              <p className="text-xs text-[#444] mb-5 max-w-xs leading-relaxed">
                {activeCategory === "All"
                  ? "Seed the 15 foundation articles to get started, or generate new articles from support ticket gaps."
                  : `Try selecting a different category or seed the knowledge base.`}
              </p>
              <div className="flex items-center gap-2">
                <button onClick={handleSeed} disabled={seeding}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg hover:bg-indigo-500/20 disabled:opacity-50 transition-colors">
                  {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Seed KB Articles
                </button>
                {activeCategory !== "All" && (
                  <button onClick={() => setActiveCategory("All")}
                    className="px-4 py-2 text-xs font-semibold bg-white/[0.04] text-[#888] border border-[#2a2a2a] rounded-lg hover:bg-white/[0.06] transition-colors">
                    View All
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((article) => (
                <ArticleCard key={article.id} article={article} onExpand={setExpandedArticle} />
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Standalone Generate (not triggered by a failed search) ─────────── */}
      {!searchResults && (
        <div id="generate-section" className="bg-[#111111] rounded-xl border border-[#2a2a2a] p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <h2 className="text-sm font-semibold text-[#ededed]">Generate Missing Article</h2>
            <span className="text-[11px] text-[#666666] bg-[#0d0d0d] border border-[#2a2a2a] px-2 py-0.5 rounded-full">GPT-4o mini</span>
          </div>
          <div className="flex gap-2">
            <input
              value={generateTitle}
              onChange={(e) => setGenerateTitle(e.target.value)}
              placeholder="Article title — e.g. 'Setting Up Microsoft Azure AD SSO'"
              className="flex-1 text-sm text-[#cccccc] bg-[#0d0d0d] border border-[#333333] rounded-lg px-3 py-2 placeholder:text-[#666666] focus:outline-none focus:border-violet-300 transition-colors"
            />
            <button
              onClick={handleGenerate}
              disabled={generating || generateTitle.trim().length < 3}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate & Save
            </button>
          </div>

          {generated && !searchResults && (
            <div className="mt-4 space-y-3">
              <div className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium",
                generated.saved
                  ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                  : "bg-amber-500/10 border border-amber-500/20 text-amber-400"
              )}>
                {generated.saved
                  ? <><Database className="w-3.5 h-3.5" /> Article saved to Knowledge Base · future searches will find it</>
                  : <><AlertTriangle className="w-3.5 h-3.5" /> Generated but not saved — Supabase not configured</>
                }
              </div>
              <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl px-5 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-violet-400" />
                  <p className="text-sm font-semibold text-violet-300">{generated.title}</p>
                  <CategoryBadge cat={generated.category} />
                </div>
                {generated.content.split("\n\n").map((para, i) => (
                  <p key={i} className="text-sm text-violet-300 leading-relaxed mb-2 last:mb-0">{para}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
