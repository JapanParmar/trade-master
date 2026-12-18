"use client";

import React, { useState } from "react";
import ScoreBadge from "@/components/scanner/ScoreBadge";
import {
    formatInr,
    getFactorBarColor,
    getOiBadgeClasses,
    getStructureBadgeClasses,
} from "@/components/scanner/scannerStyles";
import type { ScoredScannerStock } from "@/lib/scannerScoring";

export interface StockCardProps {
    stock: ScoredScannerStock;
    isWatched: boolean;
    onToggleWatchlist: (symbol: string) => void;
    onViewChart: (stock: ScoredScannerStock) => void;
}

export default function StockCard({
    stock,
    isWatched,
    onToggleWatchlist,
    onViewChart,
}: StockCardProps) {
    const [showBreakdown, setShowBreakdown] = useState(false);

    const isPositive = stock.changePercent >= 0;
    const isRsPos = stock.rsVsNiftyPct >= 0;

    return (
        <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-emerald-500/40">
            <div>
                {/* Header: Rank, Symbol, Direction, Confluence Score */}
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span
                                className={`inline-flex h-5 items-center rounded-md px-1.5 font-mono text-[10.5px] font-extrabold tabular-nums ${
                                    stock.rank <= 3
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-slate-100 text-slate-600 dark:bg-[#192030] dark:text-slate-300"
                                }`}
                            >
                                #{stock.rank}
                            </span>
                            <span
                                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                                    stock.direction === "Long"
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                }`}
                            >
                                {stock.direction === "Long" ? "▲ Long" : "▼ Short"}
                            </span>
                            {stock.isFnO && (
                                <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-slate-600 dark:border-[#2a3449] dark:bg-[#182030] dark:text-slate-300">
                                    F&amp;O
                                </span>
                            )}
                            <span className="rounded border border-slate-200/80 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-500 dark:border-[#222c40] dark:text-slate-400">
                                {stock.marketCapTier}
                            </span>
                        </div>

                        <h3 className="font-display mt-2 truncate text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
                            {stock.symbol}
                        </h3>
                        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                            {stock.name}
                        </p>
                    </div>

                    <ScoreBadge
                        score={stock.confluenceScore}
                        factors={stock.factors}
                        size="lg"
                        showTierLabel
                    />
                </div>

                {/* Price + % Change + RS vs Nifty */}
                <div className="mt-4 flex items-end justify-between border-y border-slate-200/70 py-3 dark:border-[#1c2434]">
                    <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            LTP
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-mono text-lg font-extrabold text-slate-950 tabular-nums dark:text-white">
                                {formatInr(stock.ltp)}
                            </span>
                            <span
                                className={`font-mono text-xs font-extrabold tabular-nums ${
                                    isPositive
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {isPositive ? "+" : ""}
                                {stock.changePercent.toFixed(2)}%
                            </span>
                        </div>
                    </div>

                    <div className="text-right">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            RS vs Nifty
                        </div>
                        <div
                            className={`font-mono text-sm font-extrabold tabular-nums ${
                                isRsPos
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                            }`}
                        >
                            {isRsPos ? "+" : ""}
                            {stock.rsVsNiftyPct.toFixed(2)}%
                        </div>
                    </div>
                </div>

                {/* 2x2 Confluence Telemetry Grid */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-2.5 py-2 dark:border-[#1e2738] dark:bg-[#121722]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Vol Expansion
                        </div>
                        <div
                            className={`mt-0.5 font-mono text-xs font-extrabold tabular-nums ${
                                stock.volumeExpansion >= 1.8
                                    ? "text-amber-600 dark:text-amber-300"
                                    : "text-slate-900 dark:text-white"
                            }`}
                        >
                            {stock.volumeExpansion.toFixed(2)}x avg
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-2.5 py-2 dark:border-[#1e2738] dark:bg-[#121722]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Sector
                        </div>
                        <div className="mt-0.5 truncate text-xs font-extrabold text-slate-900 dark:text-white">
                            {stock.sectorName}
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-2.5 py-2 dark:border-[#1e2738] dark:bg-[#121722]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            OI Buildup
                        </div>
                        <span
                            className={`mt-1 inline-flex rounded border px-1.5 py-0.5 text-[10.5px] font-bold ${getOiBadgeClasses(
                                stock.oiBuildup
                            )}`}
                        >
                            {stock.oiBuildup}
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-2.5 py-2 dark:border-[#1e2738] dark:bg-[#121722]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Structure
                        </div>
                        <span
                            className={`mt-1 inline-flex rounded border px-1.5 py-0.5 text-[10.5px] font-bold ${getStructureBadgeClasses(
                                stock.structureStatus
                            )}`}
                        >
                            {stock.structureStatus}
                        </span>
                    </div>
                </div>

                {/* Expandable "Why this score?" Section */}
                {showBreakdown && (
                    <div className="mt-3 space-y-2 rounded-xl border border-slate-200/90 bg-slate-50/80 p-3 dark:border-[#222c40] dark:bg-[#0b0f17]">
                        <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            Why This Score?
                        </div>
                        {stock.factors.map((f) => (
                            <div key={f.key} className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-bold text-slate-700 dark:text-slate-200">
                                        {f.label} ({f.weightPct}%)
                                    </span>
                                    <span className="font-mono font-extrabold text-slate-950 tabular-nums dark:text-white">
                                        +{f.weightedPoints.toFixed(1)} pts
                                    </span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1d2638]">
                                    <div
                                        style={{ width: `${f.rawScore}%` }}
                                        className={`h-full rounded-full ${getFactorBarColor(
                                            f.rawScore
                                        )}`}
                                    />
                                </div>
                                <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                                    {f.explanation}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Card Footer Actions */}
            <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                <button
                    type="button"
                    onClick={() => setShowBreakdown((v) => !v)}
                    aria-expanded={showBreakdown}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-slate-400 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-300 dark:hover:border-slate-500"
                >
                    {showBreakdown ? "Hide Why ▲" : "Why This Score? ▼"}
                </button>

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => onToggleWatchlist(stock.symbol)}
                        aria-label={
                            isWatched
                                ? `Remove ${stock.symbol} from watchlist`
                                : `Add ${stock.symbol} to watchlist`
                        }
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-sm transition-colors ${
                            isWatched
                                ? "border-amber-400 bg-amber-50 text-amber-600 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                                : "border-slate-200 bg-white text-slate-400 hover:text-amber-500 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-500 dark:hover:text-amber-300"
                        }`}
                    >
                        {isWatched ? "★" : "☆"}
                    </button>

                    <button
                        type="button"
                        onClick={() => onViewChart(stock)}
                        className="h-8 rounded-lg bg-slate-950 px-3 text-[11px] font-extrabold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                    >
                        View Chart
                    </button>
                </div>
            </div>
        </article>
    );
}
