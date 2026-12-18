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
        <section className="letters-card flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                        <span>{eyebrow}</span>
                    </span>

                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
                            hasQuotes
                                ? "border-[#bebecc] bg-[#f5f5f5] text-[#070709] dark:border-[#2a3449] dark:bg-[#141a26] dark:text-slate-200"
                                : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
                        }`}
                    >
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                hasQuotes
                                    ? "bg-[#2597d0] animate-pulse"
                                    : "bg-rose-500"
                            }`}
                        />
                        {hasQuotes
                            ? wsStatus === "connected"
                                ? `Yahoo WS · ${tickCount} ticks`
                                : "Live Snapshot"
                            : wsStatus === "loading"
                              ? "Connecting..."
                              : "Feed Offline"}
                    </span>

                    <span className="font-mono text-[11px] font-medium text-[#8b8b8b] dark:text-slate-400">
                        {timeLabel}
                    </span>
                </div>

                <h1 className="font-display text-2xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[34px] dark:text-white">
                    {title}
                </h1>
                <p className="max-w-3xl text-[14px] leading-[1.49] tracking-[-0.01em] text-[#60606c] sm:text-[15px] dark:text-slate-400">
                    {subtitle}
                </p>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
                <button
                    type="button"
                    onClick={onRefresh}
                    className="letters-pill-ghost h-10 gap-1.5 border-[#bebecc] px-4 text-[13px] text-[#070709] dark:border-[#2c364b] dark:text-slate-100"
                >
                    <span className="text-[#2597d0]">↻</span>
                    <span>Refresh Feed</span>
                </button>
            </div>
        </section>
    );
}
