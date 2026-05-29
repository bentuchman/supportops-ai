"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Wand2, Network, Bot,
  BarChart2, BarChart3, BookOpen, Settings, Zap, X,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem  = { label: string; href: string; icon: React.ElementType };
type NavGroup = { heading?: string; items: NavItem[] };

const navGroups: NavGroup[] = [
  {
    items: [
      { label: "Overview",      href: "/overview",  icon: LayoutDashboard },
      { label: "Analyze",       href: "/analyze",   icon: Wand2 },
      { label: "Workflow",      href: "/workflow",  icon: Network },
      { label: "Agents",        href: "/agents",    icon: Bot },
    ],
  },
  {
    heading: "Intelligence",
    items: [
      { label: "Analytics",     href: "/analytics", icon: BarChart2 },
      { label: "Insights",      href: "/insights",  icon: BarChart3 },
      { label: "Knowledge Base",href: "/kb",        icon: BookOpen },
    ],
  },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  const content = (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-[#1e1e1e] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.35)]">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-semibold text-[#ededed] tracking-tight">SupportOps AI</span>
        </div>
        {/* Close button — mobile only */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden text-[#555] hover:text-[#888] transition-colors p-1 -mr-1"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-4 space-y-6 overflow-y-auto">
        {navGroups.map((group, gi) => (
          <div key={gi}>
            {group.heading && (
              <p className="text-[10px] font-semibold text-[#444] uppercase tracking-widest px-3 mb-1.5">
                {group.heading}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + "/");
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150",
                      active
                        ? "bg-white/[0.08] text-[#ededed]"
                        : "text-[#666] hover:text-[#aaa] hover:bg-white/[0.04]"
                    )}
                  >
                    <Icon className={cn("w-4 h-4 shrink-0 transition-colors", active ? "text-indigo-400" : "text-[#444]")} />
                    <span className={cn("font-medium text-sm", active ? "text-[#ededed]" : "text-[#666]")}>
                      {label}
                    </span>
                    {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-2.5 py-4 border-t border-[#1e1e1e] space-y-0.5 shrink-0">
        <Link
          href="/settings"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#555] hover:text-[#aaa] hover:bg-white/[0.04] transition-all"
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </Link>
        <div className="flex items-center gap-2.5 px-3 py-2">
          <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
            <span className="text-xs font-semibold text-indigo-400">A</span>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#888] truncate font-medium">Acme Corp</p>
            <p className="text-[11px] text-[#444] truncate">Growth plan</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar — static, always visible */}
      <aside className="hidden lg:flex flex-col w-56 min-h-screen bg-[#0a0a0a] border-r border-[#1e1e1e] shrink-0">
        {content}
      </aside>

      {/* Mobile sidebar — fixed drawer, animated */}
      <aside className={cn(
        "lg:hidden fixed inset-y-0 left-0 z-30 flex flex-col w-72 bg-[#0a0a0a] border-r border-[#1e1e1e]",
        "transition-transform duration-200 ease-in-out will-change-transform",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        {content}
      </aside>
    </>
  );
}
