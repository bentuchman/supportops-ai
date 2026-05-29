"use client";

import { useState, useMemo } from "react";
import { Search, SlidersHorizontal, ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { mockTickets } from "@/lib/mock-data";
import { Ticket, TicketCategory, TicketStatus, TicketSentiment } from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

const statusConfig: Record<TicketStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-blue-50 text-blue-700 border-blue-200" },
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
  solved: { label: "Solved", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  closed: { label: "Closed", className: "bg-gray-100 text-gray-500 border-gray-200" },
};

const priorityConfig: Record<Ticket["priority"], { label: string; dot: string }> = {
  low: { label: "Low", dot: "bg-gray-300" },
  normal: { label: "Normal", dot: "bg-blue-400" },
  high: { label: "High", dot: "bg-amber-400" },
  urgent: { label: "Urgent", dot: "bg-red-500" },
};

const sentimentConfig: Record<TicketSentiment, { label: string; className: string }> = {
  positive: { label: "Positive", className: "text-emerald-600" },
  neutral: { label: "Neutral", className: "text-gray-500" },
  negative: { label: "Negative", className: "text-red-500" },
};

type SortKey = "createdAt" | "priority" | "status" | "category" | "confidence";
type SortDir = "asc" | "desc";

const ALL = "All";

export default function TicketsView() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>(ALL);
  const [filterCategory, setFilterCategory] = useState<string>(ALL);
  const [filterSentiment, setFilterSentiment] = useState<string>(ALL);
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const categories = useMemo(
    () => [ALL, ...Array.from(new Set(mockTickets.map((t) => t.category))).sort()],
    []
  );

  const filtered = useMemo(() => {
    let result = mockTickets.filter((t) => {
      if (search && !t.subject.toLowerCase().includes(search.toLowerCase()) &&
          !t.customerName.toLowerCase().includes(search.toLowerCase()) &&
          !t.id.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterStatus !== ALL && t.status !== filterStatus) return false;
      if (filterCategory !== ALL && t.category !== filterCategory) return false;
      if (filterSentiment !== ALL && t.sentiment !== filterSentiment) return false;
      return true;
    });

    result = [...result].sort((a, b) => {
      let av: string | number = a[sortKey] as string | number;
      let bv: string | number = b[sortKey] as string | number;
      const priorityOrder = { urgent: 4, high: 3, normal: 2, low: 1 };
      if (sortKey === "priority") {
        av = priorityOrder[a.priority];
        bv = priorityOrder[b.priority];
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [search, filterStatus, filterCategory, filterSentiment, sortKey, sortDir]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
    setPage(1);
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronsUpDown className="w-3 h-3 text-gray-300 ml-1" />;
    return sortDir === "desc"
      ? <ChevronDown className="w-3 h-3 text-indigo-500 ml-1" />
      : <ChevronUp className="w-3 h-3 text-indigo-500 ml-1" />;
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Ticket Intelligence</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {filtered.length} tickets · AI-classified
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets, customers…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-gray-50 placeholder:text-gray-400"
            />
          </div>
          <SlidersHorizontal className="w-4 h-4 text-gray-400 shrink-0" />
          {[
            { label: "Status", value: filterStatus, setter: setFilterStatus, options: [ALL, "open", "pending", "solved", "closed"] },
            { label: "Category", value: filterCategory, setter: setFilterCategory, options: categories },
            { label: "Sentiment", value: filterSentiment, setter: setFilterSentiment, options: [ALL, "positive", "neutral", "negative"] },
          ].map(({ label, value, setter, options }) => (
            <div key={label} className="flex items-center gap-1.5">
              <label className="text-xs text-gray-500 shrink-0">{label}</label>
              <select
                value={value}
                onChange={(e) => { setter(e.target.value); setPage(1); }}
                className="text-sm border border-gray-200 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 text-gray-700 cursor-pointer"
              >
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 w-28">ID</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Subject</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Customer</th>
                <th
                  className="text-left px-4 py-3 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700 whitespace-nowrap"
                  onClick={() => handleSort("category")}
                >
                  <span className="flex items-center">Category <SortIcon col="category" /></span>
                </th>
                <th
                  className="text-left px-4 py-3 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700"
                  onClick={() => handleSort("status")}
                >
                  <span className="flex items-center">Status <SortIcon col="status" /></span>
                </th>
                <th
                  className="text-left px-4 py-3 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700"
                  onClick={() => handleSort("priority")}
                >
                  <span className="flex items-center">Priority <SortIcon col="priority" /></span>
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Sentiment</th>
                <th
                  className="text-left px-4 py-3 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700"
                  onClick={() => handleSort("confidence")}
                >
                  <span className="flex items-center">Confidence <SortIcon col="confidence" /></span>
                </th>
                <th
                  className="text-left px-4 py-3 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700 whitespace-nowrap"
                  onClick={() => handleSort("createdAt")}
                >
                  <span className="flex items-center">Created <SortIcon col="createdAt" /></span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((ticket, i) => {
                const sc = statusConfig[ticket.status];
                const pc = priorityConfig[ticket.priority];
                const sentc = sentimentConfig[ticket.sentiment];
                return (
                  <tr
                    key={ticket.id}
                    className={cn(
                      "border-b border-gray-50 hover:bg-gray-50/60 transition-colors",
                      i % 2 === 0 ? "" : "bg-gray-50/20"
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs text-indigo-600 font-medium">{ticket.id}</span>
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="text-gray-900 font-medium truncate text-sm">{ticket.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{ticket.productArea}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-gray-700 text-sm whitespace-nowrap">{ticket.customerName}</p>
                      <p className="text-xs text-gray-400 truncate max-w-[140px]">{ticket.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-gray-600 whitespace-nowrap">{ticket.category}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border", sc.className)}>
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="flex items-center gap-1.5 text-xs text-gray-600 whitespace-nowrap">
                        <span className={cn("w-1.5 h-1.5 rounded-full", pc.dot)} />
                        {pc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={cn("text-xs font-medium", sentc.className)}>
                        {sentc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-400"
                            style={{ width: `${ticket.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">{Math.round(ticket.confidence * 100)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-gray-400 whitespace-nowrap">
                        {formatRelativeTime(ticket.createdAt)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100 bg-gray-50/40">
          <span className="text-xs text-gray-500">
            Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = page <= 3 ? i + 1 : page - 2 + i;
              if (pageNum > totalPages) return null;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={cn(
                    "px-3 py-1.5 text-xs rounded-lg border transition-colors",
                    page === pageNum
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "border-gray-200 text-gray-600 hover:bg-gray-100"
                  )}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
