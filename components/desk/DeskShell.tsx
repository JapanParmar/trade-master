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
                    <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M10 6v4l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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
                    <path d="M2.5 10h3l2.2-5 3.6 10 2.4-5h3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "insider-strategy":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <path d="M10 2.5L16.5 6v8L10 17.5 3.5 14V6L10 2.5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                    <circle cx="10" cy="10" r="2.2" fill="currentColor" />
                </svg>
            );
        case "sector-scope":
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <rect x="3" y="3" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="11" y="3" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="3" y="11" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="11" y="11" width="6" height="6" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
                    <path d="M3 14l4.5-4.5 3.2 3.2L17 5.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12.5 5.5H17V10" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
    }
}

export default function DeskShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isHub = pathname === "/desk";

    return (
        <div className="quant-grid-bg flex-1 w-full">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-3 py-4 sm:px-6 sm:py-6 lg:flex-row lg:items-start lg:gap-6">
                {/* Mobile / Tablet Module Tab Strip (< lg) */}
                <nav
                    aria-label="Pro Desk modules"
                    className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
                >
                    <Link
                        href="/desk"
                        className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-extrabold transition-all ${
                            isHub
                                ? "border-emerald-500/40 bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                : "border-slate-200 bg-white text-slate-700 hover:text-slate-950 dark:border-[#222b3c] dark:bg-[#0d1118] dark:text-slate-300"
                        }`}
                    >
                        All 6 Modules
                    </Link>
                    {DESK_MODULES.map((mod) => {
                        const active = pathname?.startsWith(mod.href);
                        return (
                            <Link
                                key={mod.href}
                                href={mod.href}
                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-all ${
                                    active
                                        ? "border-emerald-500/40 bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                        : "border-slate-200 bg-white text-slate-700 hover:text-slate-950 dark:border-[#222b3c] dark:bg-[#0d1118] dark:text-slate-300 dark:hover:text-white"
                                }`}
                            >
                                <ModuleIcon slug={mod.slug} className="h-3.5 w-3.5" />
                                <span>{mod.title}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Desktop Sticky SaaS Sidebar (lg+) */}
                <aside className="hidden w-64 shrink-0 lg:sticky lg:top-20 lg:block">
                    <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-sm backdrop-blur-sm dark:border-[#222b3c] dark:bg-[#0d1118]/95">
                        <div className="mb-2 flex items-center justify-between px-2 pt-1">
                            <span className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                Pro Analytics Suite
                            </span>
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                6 TOOLS
                            </span>
                        </div>

                        <nav aria-label="Pro Desk sidebar" className="space-y-1">
                            <Link
                                href="/desk"
                                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all ${
                                    isHub
                                        ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-[#151c29] dark:hover:text-white"
                                }`}
                            >
                                <span>Suite Command Hub</span>
                                <span className="font-mono text-[10px] opacity-75">ALL</span>
                            </Link>

                            <div className="my-2 border-t border-slate-200/80 dark:border-[#1e2636]" />

                            {DESK_MODULES.map((mod) => {
                                const active = pathname?.startsWith(mod.href);
                                return (
                                    <Link
                                        key={mod.href}
                                        href={mod.href}
                                        className={`group flex items-start gap-2.5 rounded-xl px-2.5 py-2.5 transition-all ${
                                            active
                                                ? "bg-slate-950 text-white shadow-sm dark:bg-[#182132] dark:text-white dark:ring-1 dark:ring-emerald-500/40"
                                                : "text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-[#141a26]"
                                        }`}
                                    >
                                        <span
                                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                                active
                                                    ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300 dark:text-emerald-400"
                                                    : "border-slate-200 bg-slate-50 text-slate-500 group-hover:text-slate-900 dark:border-[#242e42] dark:bg-[#111622] dark:text-slate-400 dark:group-hover:text-white"
                                            }`}
                                        >
                                            <ModuleIcon slug={mod.slug} className="h-3.5 w-3.5" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="truncate text-xs font-extrabold tracking-tight">
                                                    {mod.title}
                                                </span>
                                                <span
                                                    className={`rounded px-1 py-px font-mono text-[8.5px] font-extrabold ${
                                                        active
                                                            ? "bg-emerald-500/20 text-emerald-300"
                                                            : "bg-slate-100 text-slate-500 dark:bg-[#1a2232] dark:text-slate-400"
                                                    }`}
                                                >
                                                    {mod.badge}
                                                </span>
                                            </div>
                                            <p
                                                className={`mt-0.5 truncate text-[10.5px] font-medium ${
                                                    active
                                                        ? "text-slate-300"
                                                        : "text-slate-500 dark:text-slate-400"
                                                }`}
                                            >
                                                {mod.subtitle}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-[#1f283a] dark:bg-[#111622]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Quick Jump
                            </div>
                            <div className="mt-2 flex flex-col gap-1.5">
                                <Link
                                    href="/scanner"
                                    className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                                >
                                    High Probability Scanner →
                                </Link>
                                <Link
                                    href="/heatmap"
                                    className="text-xs font-bold text-slate-700 hover:underline dark:text-slate-300"
                                >
                                    Quant Pulse Heatmap →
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
