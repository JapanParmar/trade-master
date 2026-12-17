"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";

const NAV_ITEMS = [
    { href: "/", label: "Overview" },
    { href: "/heatmap", label: "Market Heatmap" },
    { href: "/money-flow", label: "Money Flow" },
];

function SunIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
            <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.9" />
            <path
                d="M10 2.2v1.9M10 15.9v1.9M2.2 10h1.9M15.9 10h1.9M4.5 4.5l1.35 1.35M14.15 14.15l1.35 1.35M15.5 4.5l-1.35 1.35M5.85 14.15L4.5 15.5"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
            />
        </svg>
    );
}

function MoonIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
            <path
                d="M16.2 12.6A6.8 6.8 0 017.4 3.8a7.1 7.1 0 108.8 8.8z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export default function AppNavbar() {
    const pathname = usePathname();
    const { isDark, toggleTheme } = useTheme();

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-[#222a3a] dark:bg-[#090c12]/90">
            <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
                {/* Brand Mark */}
                <Link href="/" className="group flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-emerald-400 shadow-sm ring-1 ring-slate-900/10 transition-transform group-hover:scale-105 dark:bg-emerald-500 dark:text-slate-950 dark:ring-emerald-400/30">
                        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                            <path
                                d="M3 13.5L7.5 9l3.2 3.2L17 5.5"
                                stroke="currentColor"
                                strokeWidth="2.3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M13 5.5h4v4"
                                stroke="currentColor"
                                strokeWidth="2.3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="font-display text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
                            TRADE<span className="text-emerald-600 dark:text-emerald-400">MASTER</span>
                        </span>
                        <span className="hidden rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600 sm:inline-block dark:border-[#283144] dark:bg-[#141923] dark:text-slate-400">
                            NSE DESK
                        </span>
                    </div>
                </Link>

                {/* Primary Route Navigation */}
                <nav aria-label="Primary" className="flex items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 dark:border-[#222a3a] dark:bg-[#111620]">
                    {NAV_ITEMS.map((item) => {
                        const active =
                            item.href === "/"
                                ? pathname === "/"
                                : pathname?.startsWith(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`rounded-lg px-3 py-1.5 text-xs font-bold tracking-tight transition-all sm:px-3.5 sm:text-[13px] ${
                                    active
                                        ? "bg-white text-slate-950 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1e2636] dark:text-white dark:ring-[#303a4f]"
                                        : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Controls: Live Indicator + Theme Toggle */}
                <div className="flex items-center gap-2">
                    <div className="hidden items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 md:flex dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>YAHOO WS</span>
                    </div>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                        title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                        className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 dark:border-[#263042] dark:bg-[#131822] dark:text-slate-100 dark:hover:bg-[#1b2230]"
                    >
                        {isDark ? (
                            <>
                                <SunIcon className="h-4 w-4 text-amber-400" />
                                <span className="hidden sm:inline">Light</span>
                            </>
                        ) : (
                            <>
                                <MoonIcon className="h-4 w-4 text-slate-700" />
                                <span className="hidden sm:inline">Dark</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </header>
    );
}
