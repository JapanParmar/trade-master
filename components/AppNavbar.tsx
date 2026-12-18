"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";

const NAV_ITEMS = [
    { href: "/", label: "Overview", mobileLabel: "Home" },
    { href: "/desk", label: "Pro Desk", mobileLabel: "Desk" },
    { href: "/scanner", label: "Scanner", mobileLabel: "Scan" },
    { href: "/heatmap", label: "Heatmap", mobileLabel: "Map" },
    { href: "/money-flow", label: "Money Flow", mobileLabel: "Flow" },
];

function SunIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
            <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.75" />
            <path
                d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.25 1.25M14.05 14.05l1.25 1.25M15.3 4.7l-1.25 1.25M5.95 14.05L4.7 15.3"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
            />
        </svg>
    );
}

function MoonIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
            <path
                d="M16.1 12.6A6.7 6.7 0 017.4 3.9a7 7 0 108.7 8.7z"
                stroke="currentColor"
                strokeWidth="1.75"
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
        <header className="sticky top-0 z-40 border-b border-[#e5e5ed] bg-white/95 backdrop-blur-md dark:border-[#222a3a] dark:bg-[#090c12]/95">
            <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
                {/* Left: Brand Wordmark + Surgical Blue Mark */}
                <Link href="/" className="group flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#e5e5ed] bg-white text-[#2597d0] shadow-2xs transition-transform group-hover:scale-105 dark:border-[#283144] dark:bg-[#141923]">
                        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                            <path
                                d="M3 13.5L7.5 9l3.2 3.2L17 5.5"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M13 5.5h4v4"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </span>
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="font-display truncate text-[17px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                            Trade Master
                        </span>
                        <span className="hidden rounded-full border border-[#bebecc] bg-white px-2 py-0.5 font-ui text-[11px] font-medium text-[#60606c] lg:inline-flex dark:border-[#283144] dark:bg-[#141923] dark:text-slate-300">
                            NSE Live
                        </span>
                    </div>
                </Link>

                {/* Center: Inter 14px 500 Navigation Cluster */}
                <nav
                    aria-label="Primary"
                    className="hidden items-center gap-1 md:flex"
                >
                    {NAV_ITEMS.map((item) => {
                        const active =
                            item.href === "/"
                                ? pathname === "/"
                                : pathname?.startsWith(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`font-ui rounded-full px-3.5 py-1.5 text-[14px] font-medium tracking-[-0.01em] transition-colors ${
                                    active
                                        ? "bg-[#f5f5f5] text-[#070709] dark:bg-[#1c2434] dark:text-white"
                                        : "text-[#60606c] hover:bg-[#f5f5f5]/70 hover:text-[#070709] dark:text-slate-400 dark:hover:bg-[#141a26] dark:hover:text-white"
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right: Live Pill + Ghost Theme Button + Obsidian Pill CTA */}
                <div className="flex shrink-0 items-center gap-2">
                    <div className="hidden items-center gap-1.5 rounded-full border border-[#bebecc] bg-white px-3 py-1.5 text-[12px] font-medium text-[#070709] sm:inline-flex dark:border-[#283144] dark:bg-[#131822] dark:text-slate-200">
                        <span className="h-2 w-2 rounded-full bg-[#2597d0] animate-pulse" />
                        <span>Yahoo WS</span>
                    </div>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                        title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                        className="letters-pill-ghost h-9 gap-1.5 border-[#bebecc] px-3 text-[13px] text-[#070709] dark:border-[#2c364b] dark:text-slate-100"
                    >
                        {isDark ? (
                            <>
                                <SunIcon className="h-4 w-4 text-[#2597d0]" />
                                <span className="hidden sm:inline">Light</span>
                            </>
                        ) : (
                            <>
                                <MoonIcon className="h-4 w-4 text-[#60606c]" />
                                <span className="hidden sm:inline">Dark</span>
                            </>
                        )}
                    </button>

                    <Link
                        href="/desk"
                        className="letters-pill-cta hidden h-9 px-4 text-[14px] sm:inline-flex"
                    >
                        Open Desk
                    </Link>
                </div>
            </div>

            {/* Mobile Sub-Navigation Bar (< md) */}
            <nav
                aria-label="Mobile navigation"
                className="grid grid-cols-5 gap-1 border-t border-[#e5e5ed] bg-[#f5f5f5]/90 px-2 py-1.5 md:hidden dark:border-[#1c2434] dark:bg-[#0c1017]"
            >
                {NAV_ITEMS.map((item) => {
                    const active =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname?.startsWith(item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`rounded-full py-1.5 text-center text-xs font-medium tracking-[-0.01em] transition-all ${
                                active
                                    ? "bg-[#070709] text-white dark:bg-white dark:text-[#070709]"
                                    : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            {item.mobileLabel}
                        </Link>
                    );
                })}
            </nav>
        </header>
    );
}
