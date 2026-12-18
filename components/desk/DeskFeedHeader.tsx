"use client";

import React from "react";
import type { LiveWsStatus } from "@/lib/useLiveNseFeed";

export interface DeskFeedHeaderProps {
    eyebrow: string;
    title: string;
    subtitle: string;
    wsStatus: LiveWsStatus;
    hasQuotes: boolean;
    tickCount: number;
    lastUpdatedMs: number | null;
    onRefresh: () => void;
}

export default function DeskFeedHeader({
    eyebrow,
    title,
    subtitle,
    wsStatus,
    hasQuotes,
    tickCount,
    lastUpdatedMs,
    onRefresh,
}: DeskFeedHeaderProps) {
    const timeLabel = lastUpdatedMs
        ? `${new Intl.DateTimeFormat("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
          }).format(new Date(lastUpdatedMs))} IST`
        : "Syncing...";

    return (
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between dark:border-[#222b3c] dark:bg-[#0d1118]">
            <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                        {eyebrow}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                            hasQuotes
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                                : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
                        }`}
                    >
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                hasQuotes
                                    ? "bg-emerald-500 animate-pulse"
                                    : "bg-rose-500"
                            }`}
                        />
                        {hasQuotes
                            ? wsStatus === "connected"
                                ? `YAHOO WS · ${tickCount} ticks`
                                : "LIVE SNAPSHOT"
                            : wsStatus === "loading"
                              ? "CONNECTING..."
                              : "FEED OFFLINE"}
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                        {timeLabel}
                    </span>
                </div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                    {title}
                </h1>
                <p className="text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                    {subtitle}
                </p>
            </div>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={onRefresh}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-800 transition-colors hover:bg-slate-50 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-100 dark:hover:bg-[#1b2230]"
                >
                    <span>↻</span>
                    <span>Refresh</span>
                </button>
            </div>
        </section>
    );
}
