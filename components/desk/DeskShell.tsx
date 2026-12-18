"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DESK_MODULES } from "@/lib/deskModules";

function ModuleIcon({ slug, className }: { slug: string; className?: string }) {
    switch (slug) {
        case "option-clock":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.75" />
                    <path d="M10 6v4l3 2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "option-apex":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <path d="M5 4v12M5 7h2v5H5zM10 3v14M10 6h2v6h-2zM15 5v10M15 8h2v4h-2z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            );
        case "market-pulse":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <path d="M2.5 10h3l2.2-5 3.6 10 2.4-5h3.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "insider-strategy":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <path d="M10 2.5L16.5 6v8L10 17.5 3.5 14V6L10 2.5z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
                    <circle cx="10" cy="10" r="2" fill="currentColor" />
                </svg>
            );
        case "sector-scope":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <rect x="3" y="3" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.65" />
                    <rect x="11" y="3" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.65" />
                    <rect x="3" y="11" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.65" />
                    <rect x="11" y="11" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.65" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <path d="M3 14l4.5-4.5 3.2 3.2L17 5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12.5 5.5H17V10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
    }
}

export default function DeskShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isHub = pathname === "/desk";

    return (
        <div className="quant-grid-bg flex-1 w-full">
            <div className="mx-auto flex max-w-[1360px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8 lg:flex-row lg:items-start lg:gap-7">
                {/* Mobile / Tablet Module Pill Strip (< lg) */}
                <nav
                    aria-label="Pro Desk modules"
                    className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
                >
                    <Link
                        href="/desk"
                        className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                            isHub
                                ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                                : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#222b3c] dark:bg-[#0d1118] dark:text-slate-300"
                        }`}
                    >
                        Command Hub
                    </Link>
                    {DESK_MODULES.map((mod) => {
                        const active = pathname?.startsWith(mod.href);
                        return (
                            <Link
                                key={mod.href}
                                href={mod.href}
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all ${
                                    active
                                        ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                                        : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#222b3c] dark:bg-[#0d1118] dark:text-slate-300 dark:hover:text-white"
                                }`}
                            >
                                <ModuleIcon
                                    slug={mod.slug}
                                    className={`h-3.5 w-3.5 ${active ? "text-[#2597d0]" : "text-[#2597d0]"}`}
                                />
                                <span>{mod.title}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Desktop Sticky Clinical Sidebar (lg+) */}
                <aside className="hidden w-64 shrink-0 lg:sticky lg:top-22 lg:block">
                    <div className="letters-card p-3.5">
                        <div className="mb-3 flex items-center justify-between px-2.5 pt-1">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                Pro Desk
                            </span>
                            <span className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-2 py-0.5 font-mono text-[10px] font-medium text-[#070709] dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-200">
                                6 Tools
                            </span>
                        </div>

                        <nav aria-label="Pro Desk sidebar" className="space-y-1">
                            <Link
                                href="/desk"
                                className={`flex items-center justify-between rounded-full px-3.5 py-2 text-[13px] font-medium transition-all ${
                                    isHub
                                        ? "bg-[#070709] text-white shadow-[var(--shadow-subtle-2)] dark:bg-white dark:text-[#070709]"
                                        : "text-[#60606c] hover:bg-[#f5f5f5] hover:text-[#070709] dark:text-slate-300 dark:hover:bg-[#151c29] dark:hover:text-white"
                                }`}
                            >
                                <span>Command Hub</span>
                                <span className="font-mono text-[10px] opacity-75">ALL</span>
                            </Link>

                            <div className="my-2.5 border-t border-[#e5e5ed] dark:border-[#1e2636]" />

                            {DESK_MODULES.map((mod) => {
                                const active = pathname?.startsWith(mod.href);
                                return (
                                    <Link
                                        key={mod.href}
                                        href={mod.href}
                                        className={`group flex items-start gap-2.5 rounded-[14px] px-2.5 py-2.5 transition-all ${
                                            active
                                                ? "bg-[#070709] text-white shadow-[var(--shadow-subtle-2)] dark:bg-[#182132] dark:text-white dark:ring-1 dark:ring-[#2597d0]/40"
                                                : "text-[#070709] hover:bg-[#f5f5f5] dark:text-slate-300 dark:hover:bg-[#141a26]"
                                        }`}
                                    >
                                        <span
                                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border transition-colors ${
                                                active
                                                    ? "border-white/15 bg-white/10 text-[#2597d0]"
                                                    : "border-[#e5e5ed] bg-white text-[#2597d0] dark:border-[#242e42] dark:bg-[#111622]"
                                            }`}
                                        >
                                            <ModuleIcon slug={mod.slug} className="h-3.5 w-3.5" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="truncate text-[13px] font-semibold tracking-[-0.01em]">
                                                    {mod.title}
                                                </span>
                                                <span
                                                    className={`rounded-full px-1.5 py-px font-mono text-[8.5px] font-medium ${
                                                        active
                                                            ? "bg-white/15 text-white/90"
                                                            : "bg-[#f5f5f5] text-[#60606c] dark:bg-[#1a2232] dark:text-slate-400"
                                                    }`}
                                                >
                                                    {mod.badge}
                                                </span>
                                            </div>
                                            <p
                                                className={`mt-0.5 truncate text-[11px] ${
                                                    active
                                                        ? "text-white/70"
                                                        : "text-[#8b8b8b] dark:text-slate-400"
                                                }`}
                                            >
                                                {mod.subtitle}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="mt-4 rounded-[12px] bg-[#f5f5f5] p-3.5 dark:bg-[#111622]">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                Workspaces
                            </div>
                            <div className="mt-2 flex flex-col gap-1.5">
                                <Link
                                    href="/scanner"
                                    className="text-[13px] font-medium text-[#070709] hover:underline dark:text-slate-200"
                                >
                                    Probability Scanner →
                                </Link>
                                <Link
                                    href="/heatmap"
                                    className="text-[13px] font-medium text-[#60606c] hover:text-[#070709] hover:underline dark:text-slate-400 dark:hover:text-white"
                                >
                                    Quant Pulse Heatmap →
                                </Link>
                                <Link
                                    href="/money-flow"
                                    className="text-[13px] font-medium text-[#60606c] hover:text-[#070709] hover:underline dark:text-slate-400 dark:hover:text-white"
                                >
                                    Capital Money Flow →
                                </Link>
                            </div>
                        </div>
                    </div>
                </aside>

                {/* Main Workspace Content */}
                <main className="min-w-0 flex-1">{children}</main>
            </div>
        </div>
    );
}
