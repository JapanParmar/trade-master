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
        <article className="letters-card group flex flex-col justify-between p-6 transition-transform duration-150 hover:-translate-y-0.5">
            <div>
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span
                                className={`inline-flex h-5 items-center rounded-full px-2 font-mono text-[10.5px] font-semibold tabular-nums ${
                                    stock.rank <= 3
                                        ? "bg-[#d7e6f5] text-[#070709] dark:bg-[#2597d0]/20 dark:text-sky-300"
                                        : "bg-[#f5f5f5] text-[#60606c] dark:bg-[#192030] dark:text-slate-300"
                                }`}
                            >
                                #{stock.rank}
                            </span>
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                    stock.direction === "Long"
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                }`}
                            >
                                {stock.direction === "Long" ? "▲ Long" : "▼ Short"}
                            </span>
                            {stock.isFnO && (
                                <span className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-2 py-0.5 font-mono text-[9.5px] font-medium text-[#60606c] dark:border-[#2a3449] dark:bg-[#182030] dark:text-slate-300">
                                    F&amp;O
                                </span>
                            )}
                            <span className="rounded-full border border-[#e5e5ed] px-2 py-0.5 text-[9.5px] font-medium text-[#8b8b8b] dark:border-[#222c40]">
                                {stock.marketCapTier}
                            </span>
                        </div>

                        <h3 className="font-display mt-2.5 truncate text-[18px] font-semibold tracking-[-0.02em] text-[#070709] dark:text-white">
                            {stock.symbol}
                        </h3>
                        <p className="truncate text-xs text-[#60606c] dark:text-slate-400">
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

                <div className="mt-4 flex items-end justify-between border-y border-[#e5e5ed] py-3 dark:border-[#1c2434]">
                    <div>
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                            LTP
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-mono text-lg font-semibold text-[#070709] tabular-nums dark:text-white">
                                {formatInr(stock.ltp)}
                            </span>
                            <span
                                className={`font-mono text-xs font-semibold tabular-nums ${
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
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                            RS vs Nifty
                        </div>
                        <div
                            className={`font-mono text-sm font-semibold tabular-nums ${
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

                <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <div className="rounded-[12px] bg-[#f5f5f5] px-3 py-2.5 dark:bg-[#121722]">
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                            Vol Expansion
                        </div>
                        <div
                            className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                                stock.volumeExpansion >= 1.8
                                    ? "text-[#2597d0]"
                                    : "text-[#070709] dark:text-white"
                            }`}
                        >
                            {stock.volumeExpansion.toFixed(2)}x avg
                        </div>
                    </div>

                    <div className="rounded-[12px] bg-[#f5f5f5] px-3 py-2.5 dark:bg-[#121722]">
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                            Sector
                        </div>
                        <div className="mt-0.5 truncate text-xs font-semibold text-[#070709] dark:text-white">
                            {stock.sectorName}
                        </div>
                    </div>

                    <div className="rounded-[12px] bg-[#f5f5f5] px-3 py-2.5 dark:bg-[#121722]">
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                            OI Buildup
                        </div>
                        <span
                            className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${getOiBadgeClasses(
                                stock.oiBuildup
                            )}`}
                        >
                            {stock.oiBuildup}
                        </span>
                    </div>

                    <div className="rounded-[12px] bg-[#f5f5f5] px-3 py-2.5 dark:bg-[#121722]">
                        <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                            Structure
                        </div>
                        <span
                            className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${getStructureBadgeClasses(
                                stock.structureStatus
                            )}`}
                        >
                            {stock.structureStatus}
                        </span>
                    </div>
                </div>

                {showBreakdown && (
                    <div className="mt-3.5 space-y-2 rounded-[12px] bg-[#f5f5f5] p-3.5 dark:bg-[#0b0f17]">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#2597d0]">
                            Why This Score?
                        </div>
                        {stock.factors.map((f) => (
                            <div key={f.key} className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-medium text-[#070709] dark:text-slate-200">
                                        {f.label} ({f.weightPct}%)
                                    </span>
                                    <span className="font-mono font-semibold text-[#070709] tabular-nums dark:text-white">
                                        +{f.weightedPoints.toFixed(1)} pts
                                    </span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-white dark:bg-[#1d2638]">
                                    <div
                                        style={{ width: `${f.rawScore}%` }}
                                        className={`h-full rounded-full ${getFactorBarColor(
                                            f.rawScore
                                        )}`}
                                    />
                                </div>
                                <p className="text-[10.5px] leading-snug text-[#60606c] dark:text-slate-400">
                                    {f.explanation}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 pt-2">
                <button
                    type="button"
                    onClick={() => setShowBreakdown((v) => !v)}
                    aria-expanded={showBreakdown}
                    className="letters-pill-ghost h-8 border-[#bebecc] px-3 text-[11px] text-[#070709] dark:border-[#253044] dark:text-slate-300"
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
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-sm transition-colors ${
                            isWatched
                                ? "border-[#070709] bg-[#d7e6f5] text-[#2597d0] dark:border-[#2597d0]/40 dark:bg-[#2597d0]/20"
                                : "border-[#bebecc] bg-white text-[#8b8b8b] hover:text-[#2597d0] dark:border-[#263044] dark:bg-[#131823]"
                        }`}
                    >
                        {isWatched ? "★" : "☆"}
                    </button>

                    <button
                        type="button"
                        onClick={() => onViewChart(stock)}
                        className="letters-pill-cta h-8 px-3.5 text-[11px]"
                    >
                        View Chart
                    </button>
                </div>
            </div>
        </article>
    );
}
