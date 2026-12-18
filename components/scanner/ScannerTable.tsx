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

export type SortField =
    | "confluenceScore"
    | "changePercent"
    | "rsVsNiftyPct"
    | "volumeExpansion"
    | "ltp";

export interface ScannerTableProps {
    stocks: ScoredScannerStock[];
    watchlist: Set<string>;
    sortField: SortField;
    sortAsc: boolean;
    onSort: (field: SortField) => void;
    onToggleWatchlist: (symbol: string) => void;
    onViewChart: (stock: ScoredScannerStock) => void;
}

function SortIcon({ active, asc }: { active: boolean; asc: boolean }) {
    if (!active) {
        return <span className="ml-1 text-[10px] text-slate-400 opacity-60">↕</span>;
    }
    return (
        <span className="ml-1 text-[10px] text-emerald-600 dark:text-emerald-400">
            {asc ? "↑" : "↓"}
        </span>
    );
}

export default function ScannerTable({
    stocks,
    watchlist,
    sortField,
    sortAsc,
    onSort,
    onToggleWatchlist,
    onViewChart,
}: ScannerTableProps) {
    const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);

    const toggleExpand = (symbol: string) => {
        setExpandedSymbol((prev) => (prev === symbol ? null : symbol));
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1140px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-slate-200/90 bg-slate-50/90 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-[#20293a] dark:bg-[#111622] dark:text-slate-400">
                            <th className="py-3 pl-4 pr-2">Rank</th>
                            <th className="px-3 py-3">Stock</th>
                            <th className="px-3 py-3 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("ltp")}
                                    className="inline-flex items-center hover:text-slate-950 dark:hover:text-white"
                                >
                                    LTP
                                    <SortIcon active={sortField === "ltp"} asc={sortAsc} />
                                </button>
                            </th>
                            <th className="px-3 py-3 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("changePercent")}
                                    className="inline-flex items-center hover:text-slate-950 dark:hover:text-white"
                                >
                                    % Chg
                                    <SortIcon
                                        active={sortField === "changePercent"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="px-3 py-3 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("rsVsNiftyPct")}
                                    className="inline-flex items-center hover:text-slate-950 dark:hover:text-white"
                                >
                                    RS vs Nifty
                                    <SortIcon
                                        active={sortField === "rsVsNiftyPct"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="px-3 py-3 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("volumeExpansion")}
                                    className="inline-flex items-center hover:text-slate-950 dark:hover:text-white"
                                >
                                    Vol Exp
                                    <SortIcon
                                        active={sortField === "volumeExpansion"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="px-3 py-3">OI Buildup</th>
                            <th className="px-3 py-3">Sector</th>
                            <th className="px-3 py-3">Structure</th>
                            <th className="px-3 py-3 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("confluenceScore")}
                                    className="inline-flex items-center hover:text-slate-950 dark:hover:text-white"
                                >
                                    Score
                                    <SortIcon
                                        active={sortField === "confluenceScore"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 text-xs dark:divide-[#1a2232]">
                        {stocks.map((stock) => {
                            const isPositive = stock.changePercent >= 0;
                            const isRsPos = stock.rsVsNiftyPct >= 0;
                            const isWatched = watchlist.has(stock.symbol);
                            const isExpanded = expandedSymbol === stock.symbol;
                            const volBarWidth = Math.min(
                                100,
                                Math.round((stock.volumeExpansion / 2.8) * 100)
                            );

                            return (
                                <React.Fragment key={stock.symbol}>
                                    <tr
                                        onClick={() => toggleExpand(stock.symbol)}
                                        className={`group cursor-pointer transition-colors ${
                                            isExpanded
                                                ? "bg-slate-50/90 dark:bg-[#131a27]"
                                                : "hover:bg-slate-50/70 dark:hover:bg-[#121824]"
                                        }`}
                                    >
                                        {/* Rank */}
                                        <td className="py-3 pl-4 pr-2 align-middle">
                                            <span
                                                className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-extrabold tabular-nums ${
                                                    stock.rank <= 3
                                                        ? "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300"
                                                        : "bg-slate-100 text-slate-600 dark:bg-[#192030] dark:text-slate-300"
                                                }`}
                                            >
                                                #{stock.rank}
                                            </span>
                                        </td>

                                        {/* Stock Name + Symbol + Direction */}
                                        <td className="px-3 py-3 align-middle">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold ${
                                                        stock.direction === "Long"
                                                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                    }`}
                                                    title={`${stock.direction} setup`}
                                                >
                                                    {stock.direction === "Long" ? "▲" : "▼"}
                                                </span>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-display text-xs font-extrabold tracking-tight text-slate-950 dark:text-white">
                                                            {stock.symbol}
                                                        </span>
                                                        {stock.isFnO && (
                                                            <span className="rounded border border-slate-200 bg-slate-100 px-1 py-px font-mono text-[9px] font-bold text-slate-600 dark:border-[#2a3449] dark:bg-[#182030] dark:text-slate-300">
                                                                F&amp;O
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="max-w-[170px] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                        {stock.name}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* LTP */}
                                        <td className="px-3 py-3 text-right align-middle font-mono text-xs font-extrabold text-slate-950 tabular-nums dark:text-white">
                                            {formatInr(stock.ltp)}
                                        </td>

                                        {/* % Change */}
                                        <td className="px-3 py-3 text-right align-middle">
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
                                        </td>

                                        {/* Relative Strength vs Nifty */}
                                        <td className="px-3 py-3 text-right align-middle">
                                            <div
                                                className={`font-mono text-xs font-extrabold tabular-nums ${
                                                    isRsPos
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : "text-rose-600 dark:text-rose-400"
                                                }`}
                                            >
                                                {isRsPos ? "+" : ""}
                                                {stock.rsVsNiftyPct.toFixed(2)}%
                                            </div>
                                            <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                                                RS {stock.rsRatio.toFixed(2)}
                                            </div>
                                        </td>

                                        {/* Volume Expansion */}
                                        <td className="px-3 py-3 text-right align-middle">
                                            <div className="inline-flex flex-col items-end gap-1">
                                                <span
                                                    className={`font-mono text-xs font-extrabold tabular-nums ${
                                                        stock.volumeExpansion >= 1.8
                                                            ? "text-amber-600 dark:text-amber-300"
                                                            : stock.volumeExpansion >= 1.3
                                                              ? "text-slate-900 dark:text-white"
                                                              : "text-slate-500 dark:text-slate-400"
                                                    }`}
                                                >
                                                    {stock.volumeExpansion.toFixed(2)}x
                                                </span>
                                                <div className="h-1 w-14 overflow-hidden rounded-full bg-slate-200 dark:bg-[#1d2536]">
                                                    <div
                                                        style={{ width: `${volBarWidth}%` }}
                                                        className={`h-full rounded-full ${
                                                            stock.volumeExpansion >= 1.8
                                                                ? "bg-amber-500"
                                                                : "bg-emerald-500"
                                                        }`}
                                                    />
                                                </div>
                                            </div>
                                        </td>

                                        {/* OI Buildup Type */}
                                        <td className="px-3 py-3 align-middle">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${getOiBadgeClasses(
                                                    stock.oiBuildup
                                                )}`}
                                            >
                                                {stock.oiBuildup}
                                            </span>
                                        </td>

                                        {/* Sector */}
                                        <td className="px-3 py-3 align-middle">
                                            <span className="inline-flex rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-700 whitespace-nowrap dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300">
                                                {stock.sectorName}
                                            </span>
                                        </td>

                                        {/* Structure Status */}
                                        <td className="px-3 py-3 align-middle">
                                            <span
                                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${getStructureBadgeClasses(
                                                    stock.structureStatus
                                                )}`}
                                            >
                                                {stock.structureStatus}
                                            </span>
                                        </td>

                                        {/* Confluence Score */}
                                        <td className="px-3 py-3 text-right align-middle">
                                            <ScoreBadge
                                                score={stock.confluenceScore}
                                                factors={stock.factors}
                                            />
                                        </td>

                                        {/* Actions */}
                                        <td
                                            className="py-3 pl-3 pr-4 text-right align-middle"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleExpand(stock.symbol)}
                                                    title="Why this score?"
                                                    aria-expanded={isExpanded}
                                                    className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                                                        isExpanded
                                                            ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-950 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
                                                    }`}
                                                >
                                                    {isExpanded ? "Hide" : "Why?"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onToggleWatchlist(stock.symbol)
                                                    }
                                                    aria-label={
                                                        isWatched
                                                            ? `Remove ${stock.symbol} from watchlist`
                                                            : `Add ${stock.symbol} to watchlist`
                                                    }
                                                    title={
                                                        isWatched
                                                            ? "Remove from Watchlist"
                                                            : "Add to Watchlist"
                                                    }
                                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition-colors ${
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
                                                    className="rounded-lg border border-slate-200 bg-slate-950 px-2.5 py-1 text-[11px] font-extrabold text-white transition-colors hover:bg-slate-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                                                >
                                                    Chart
                                                </button>
                                            </div>
                                        </td>
                                    </tr>

                                    {/* Expandable "Why this score?" Factor Breakdown Row */}
                                    {isExpanded && (
                                        <tr className="bg-slate-50/80 dark:bg-[#0b0f16]">
                                            <td colSpan={11} className="px-4 py-4">
                                                <div className="rounded-xl border border-slate-200/90 bg-white p-4 dark:border-[#222c40] dark:bg-[#111723]">
                                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                                                Why This Score · {stock.symbol}
                                                            </span>
                                                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                                {stock.thesis}
                                                            </span>
                                                        </div>
                                                        {stock.oiIsProxy && (
                                                            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-500 dark:border-[#253044] dark:bg-[#161e2e] dark:text-slate-400">
                                                                Live OI inferred from Price + RVOL
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                                                        {stock.factors.map((f) => (
                                                            <div
                                                                key={f.key}
                                                                className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-[#1f283a] dark:bg-[#0d121c]"
                                                            >
                                                                <div className="flex items-center justify-between gap-1">
                                                                    <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">
                                                                        {f.label}
                                                                    </span>
                                                                    <span className="font-mono text-[10px] font-bold text-slate-400">
                                                                        {f.weightPct}%
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1.5 flex items-baseline justify-between">
                                                                    <span className="font-mono text-sm font-extrabold text-slate-950 tabular-nums dark:text-white">
                                                                        +{f.weightedPoints.toFixed(1)}
                                                                        <span className="text-[10px] font-semibold text-slate-400">
                                                                            /{f.weightPct}
                                                                        </span>
                                                                    </span>
                                                                    <span className="font-mono text-[10.5px] font-bold text-slate-500 tabular-nums dark:text-slate-400">
                                                                        {f.rawScore}/100
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1d2638]">
                                                                    <div
                                                                        style={{
                                                                            width: `${f.rawScore}%`,
                                                                        }}
                                                                        className={`h-full rounded-full ${getFactorBarColor(
                                                                            f.rawScore
                                                                        )}`}
                                                                    />
                                                                </div>
                                                                <p className="mt-2 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                                                                    {f.explanation}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
