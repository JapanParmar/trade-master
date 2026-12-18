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
        return <span className="ml-1 text-[10px] text-[#8b8b8b] opacity-60">↕</span>;
    }
    return (
        <span className="ml-1 text-[10px] text-[#2597d0]">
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
        <div className="letters-card overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1140px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-[#e5e5ed] bg-[#f5f5f5] text-[11px] font-medium uppercase tracking-wider text-[#60606c] dark:border-[#20293a] dark:bg-[#111622] dark:text-slate-400">
                            <th className="py-3.5 pl-5 pr-2">Rank</th>
                            <th className="px-3 py-3.5">Stock</th>
                            <th className="px-3 py-3.5 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("ltp")}
                                    className="inline-flex items-center hover:text-[#070709] dark:hover:text-white"
                                >
                                    LTP
                                    <SortIcon active={sortField === "ltp"} asc={sortAsc} />
                                </button>
                            </th>
                            <th className="px-3 py-3.5 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("changePercent")}
                                    className="inline-flex items-center hover:text-[#070709] dark:hover:text-white"
                                >
                                    % Chg
                                    <SortIcon
                                        active={sortField === "changePercent"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="px-3 py-3.5 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("rsVsNiftyPct")}
                                    className="inline-flex items-center hover:text-[#070709] dark:hover:text-white"
                                >
                                    RS vs Nifty
                                    <SortIcon
                                        active={sortField === "rsVsNiftyPct"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="px-3 py-3.5 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("volumeExpansion")}
                                    className="inline-flex items-center hover:text-[#070709] dark:hover:text-white"
                                >
                                    Vol Exp
                                    <SortIcon
                                        active={sortField === "volumeExpansion"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="px-3 py-3.5">OI Buildup</th>
                            <th className="px-3 py-3.5">Sector</th>
                            <th className="px-3 py-3.5">Structure</th>
                            <th className="px-3 py-3.5 text-right">
                                <button
                                    type="button"
                                    onClick={() => onSort("confluenceScore")}
                                    className="inline-flex items-center hover:text-[#070709] dark:hover:text-white"
                                >
                                    Score
                                    <SortIcon
                                        active={sortField === "confluenceScore"}
                                        asc={sortAsc}
                                    />
                                </button>
                            </th>
                            <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5ed] text-xs dark:divide-[#1a2232]">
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
                                                ? "bg-[#d7e6f5]/35 dark:bg-[#131a27]"
                                                : "hover:bg-[#f5f5f5]/70 dark:hover:bg-[#121824]"
                                        }`}
                                    >
                                        <td className="py-3.5 pl-5 pr-2 align-middle">
                                            <span
                                                className={`inline-flex h-6 min-w-[30px] items-center justify-center rounded-full px-2 font-mono text-[11px] font-semibold tabular-nums ${
                                                    stock.rank <= 3
                                                        ? "bg-[#d7e6f5] text-[#070709] dark:bg-[#2597d0]/20 dark:text-sky-300"
                                                        : "bg-[#f5f5f5] text-[#60606c] dark:bg-[#192030] dark:text-slate-300"
                                                }`}
                                            >
                                                #{stock.rank}
                                            </span>
                                        </td>

                                        <td className="px-3 py-3.5 align-middle">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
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
                                                        <span className="font-display text-[13px] font-semibold tracking-tight text-[#070709] dark:text-white">
                                                            {stock.symbol}
                                                        </span>
                                                        {stock.isFnO && (
                                                            <span className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-1.5 py-px font-mono text-[9px] font-medium text-[#60606c] dark:border-[#2a3449] dark:bg-[#182030] dark:text-slate-300">
                                                                F&amp;O
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="max-w-[170px] truncate text-[11px] text-[#8b8b8b]">
                                                        {stock.name}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-3 py-3.5 text-right align-middle font-mono text-xs font-semibold text-[#070709] tabular-nums dark:text-white">
                                            {formatInr(stock.ltp)}
                                        </td>

                                        <td className="px-3 py-3.5 text-right align-middle">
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
                                        </td>

                                        <td className="px-3 py-3.5 text-right align-middle">
                                            <div
                                                className={`font-mono text-xs font-semibold tabular-nums ${
                                                    isRsPos
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : "text-rose-600 dark:text-rose-400"
                                                }`}
                                            >
                                                {isRsPos ? "+" : ""}
                                                {stock.rsVsNiftyPct.toFixed(2)}%
                                            </div>
                                            <div className="font-mono text-[10px] text-[#8b8b8b] tabular-nums">
                                                RS {stock.rsRatio.toFixed(2)}
                                            </div>
                                        </td>

                                        <td className="px-3 py-3.5 text-right align-middle">
                                            <div className="inline-flex flex-col items-end gap-1">
                                                <span
                                                    className={`font-mono text-xs font-semibold tabular-nums ${
                                                        stock.volumeExpansion >= 1.8
                                                            ? "text-[#2597d0]"
                                                            : stock.volumeExpansion >= 1.3
                                                              ? "text-[#070709] dark:text-white"
                                                              : "text-[#8b8b8b]"
                                                    }`}
                                                >
                                                    {stock.volumeExpansion.toFixed(2)}x
                                                </span>
                                                <div className="h-1 w-14 overflow-hidden rounded-full bg-[#e5e5ed] dark:bg-[#1d2536]">
                                                    <div
                                                        style={{ width: `${volBarWidth}%` }}
                                                        className="h-full rounded-full bg-[#2597d0]"
                                                    />
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-3 py-3.5 align-middle">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${getOiBadgeClasses(
                                                    stock.oiBuildup
                                                )}`}
                                            >
                                                {stock.oiBuildup}
                                            </span>
                                        </td>

                                        <td className="px-3 py-3.5 align-middle">
                                            <span className="inline-flex rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-2.5 py-0.5 text-[11px] font-medium text-[#60606c] whitespace-nowrap dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300">
                                                {stock.sectorName}
                                            </span>
                                        </td>

                                        <td className="px-3 py-3.5 align-middle">
                                            <span
                                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${getStructureBadgeClasses(
                                                    stock.structureStatus
                                                )}`}
                                            >
                                                {stock.structureStatus}
                                            </span>
                                        </td>

                                        <td className="px-3 py-3.5 text-right align-middle">
                                            <ScoreBadge
                                                score={stock.confluenceScore}
                                                factors={stock.factors}
                                            />
                                        </td>

                                        <td
                                            className="py-3.5 pl-3 pr-5 text-right align-middle"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleExpand(stock.symbol)}
                                                    title="Why this score?"
                                                    aria-expanded={isExpanded}
                                                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                                        isExpanded
                                                            ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                                                            : "border-[#bebecc] bg-white text-[#60606c] hover:border-[#070709] hover:text-[#070709] dark:border-[#263044] dark:bg-[#131823] dark:text-slate-300"
                                                    }`}
                                                >
                                                    {isExpanded ? "Hide" : "Why?"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onToggleWatchlist(stock.symbol)}
                                                    aria-label={
                                                        isWatched
                                                            ? `Remove ${stock.symbol} from watchlist`
                                                            : `Add ${stock.symbol} to watchlist`
                                                    }
                                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full border text-xs transition-colors ${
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
                                                    className="letters-pill-cta px-3 py-1 text-[11px]"
                                                >
                                                    Chart
                                                </button>
                                            </div>
                                        </td>
                                    </tr>

                                    {isExpanded && (
                                        <tr className="bg-[#f5f5f5]/80 dark:bg-[#0b0f16]">
                                            <td colSpan={11} className="px-5 py-4">
                                                <div className="rounded-[14px] border border-[#e5e5ed] bg-white p-5 dark:border-[#222c40] dark:bg-[#111723]">
                                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2597d0]">
                                                                Why This Score · {stock.symbol}
                                                            </span>
                                                            <span className="text-xs font-medium text-[#60606c] dark:text-slate-300">
                                                                {stock.thesis}
                                                            </span>
                                                        </div>
                                                        {stock.oiIsProxy && (
                                                            <span className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-2.5 py-0.5 font-mono text-[10px] text-[#8b8b8b] dark:border-[#253044] dark:bg-[#161e2e]">
                                                                Live OI inferred from Price + RVOL
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                                                        {stock.factors.map((f) => (
                                                            <div
                                                                key={f.key}
                                                                className="rounded-[12px] bg-[#f5f5f5] p-3.5 dark:bg-[#0d121c]"
                                                            >
                                                                <div className="flex items-center justify-between gap-1">
                                                                    <span className="text-[11px] font-semibold text-[#070709] dark:text-slate-200">
                                                                        {f.label}
                                                                    </span>
                                                                    <span className="font-mono text-[10px] text-[#8b8b8b]">
                                                                        {f.weightPct}%
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1.5 flex items-baseline justify-between">
                                                                    <span className="font-mono text-sm font-semibold text-[#070709] tabular-nums dark:text-white">
                                                                        +{f.weightedPoints.toFixed(1)}
                                                                        <span className="text-[10px] font-normal text-[#8b8b8b]">
                                                                            /{f.weightPct}
                                                                        </span>
                                                                    </span>
                                                                    <span className="font-mono text-[10.5px] text-[#60606c] tabular-nums dark:text-slate-400">
                                                                        {f.rawScore}/100
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white dark:bg-[#1d2638]">
                                                                    <div
                                                                        style={{
                                                                            width: `${f.rawScore}%`,
                                                                        }}
                                                                        className={`h-full rounded-full ${getFactorBarColor(
                                                                            f.rawScore
                                                                        )}`}
                                                                    />
                                                                </div>
                                                                <p className="mt-2 text-[11px] leading-snug text-[#60606c] dark:text-slate-400">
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
