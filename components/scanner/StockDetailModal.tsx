"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import ScoreBadge from "@/components/scanner/ScoreBadge";
import {
    formatInr,
    getFactorBarColor,
    getOiBadgeClasses,
    getStructureBadgeClasses,
} from "@/components/scanner/scannerStyles";
import type { ScoredScannerStock } from "@/lib/scannerScoring";

export interface StockDetailModalProps {
    stock: ScoredScannerStock | null;
    isWatched: boolean;
    onClose: () => void;
    onToggleWatchlist: (symbol: string) => void;
}

export default function StockDetailModal({
    stock,
    isWatched,
    onClose,
    onToggleWatchlist,
}: StockDetailModalProps) {
    useEffect(() => {
        if (!stock) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [stock, onClose]);

    if (!stock) return null;

    const isPositive = stock.changePercent >= 0;
    const low = stock.low ?? Math.min(stock.ltp, stock.previousClose);
    const high = stock.high ?? Math.max(stock.ltp, stock.previousClose);
    const open = stock.open ?? stock.previousClose;
    const rangeSpan = Math.max(0.01, high - low);
    const ltpPosPct = Math.min(
        100,
        Math.max(0, ((stock.ltp - low) / rangeSpan) * 100)
    );
    const openPosPct = Math.min(
        100,
        Math.max(0, ((open - low) / rangeSpan) * 100)
    );

    const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
        `NSE:${stock.symbol}`
    )}`;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={`${stock.symbol} Setup & Chart Analysis`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#070709]/45 p-3 backdrop-blur-xs sm:p-6"
            onClick={onClose}
        >
            <div
                className="letters-card max-h-[90dvh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-[#e5e5ed] pb-4 dark:border-[#1f2839]">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#f5f5f5] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#070709] dark:bg-[#192132] dark:text-slate-300">
                                Rank #{stock.rank}
                            </span>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                                    stock.direction === "Long"
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                }`}
                            >
                                {stock.direction} Setup
                            </span>
                            <span className="rounded-full border border-[#e5e5ed] px-2.5 py-0.5 text-xs font-medium text-[#60606c] dark:border-[#253044] dark:text-slate-300">
                                {stock.sectorName}
                            </span>
                        </div>
                        <h2 className="font-display mt-2.5 text-2xl font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                            {stock.symbol}{" "}
                            <span className="text-sm font-normal text-[#8b8b8b]">
                                · {stock.name}
                            </span>
                        </h2>
                    </div>

                    <div className="flex items-center gap-2">
                        <ScoreBadge
                            score={stock.confluenceScore}
                            size="lg"
                            showTierLabel
                        />
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close modal"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e5e5ed] text-sm font-medium text-[#60606c] hover:bg-[#f5f5f5] hover:text-[#070709] dark:border-[#263044] dark:text-slate-400 dark:hover:bg-[#192132] dark:hover:text-white"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Price & Intraday Range Structure */}
                <div className="mt-4 rounded-[14px] bg-[#f5f5f5] p-4 dark:bg-[#121723]">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-2xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                {formatInr(stock.ltp)}
                            </span>
                            <span
                                className={`font-mono text-sm font-semibold tabular-nums ${
                                    isPositive
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {isPositive ? "+" : ""}
                                {stock.changePercent.toFixed(2)}%
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getOiBadgeClasses(
                                    stock.oiBuildup
                                )}`}
                            >
                                {stock.oiBuildup}
                            </span>
                            <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStructureBadgeClasses(
                                    stock.structureStatus
                                )}`}
                            >
                                {stock.structureStatus}
                            </span>
                        </div>
                    </div>

                    <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#60606c] dark:text-slate-400">
                            <span>Day Low: {formatInr(low)}</span>
                            <span>Range Position: {Math.round(ltpPosPct)}%</span>
                            <span>Day High: {formatInr(high)}</span>
                        </div>
                        <div className="relative h-2.5 w-full rounded-full bg-white dark:bg-[#1e2738]">
                            <div
                                style={{
                                    left: `${Math.min(openPosPct, ltpPosPct)}%`,
                                    width: `${Math.max(4, Math.abs(ltpPosPct - openPosPct))}%`,
                                }}
                                className={`absolute top-0 h-full rounded-full ${
                                    isPositive ? "bg-emerald-500/60" : "bg-rose-500/60"
                                }`}
                            />
                            <div
                                style={{ left: `${openPosPct}%` }}
                                title={`Open: ${formatInr(open)}`}
                                className="absolute -top-0.5 h-3.5 w-0.5 -translate-x-1/2 bg-[#60606c] dark:bg-slate-300"
                            />
                            <div
                                style={{ left: `${ltpPosPct}%` }}
                                title={`LTP: ${formatInr(stock.ltp)}`}
                                className="absolute -top-1 h-4.5 w-2 -translate-x-1/2 rounded-full border-2 border-white bg-[#2597d0] shadow dark:border-[#0d1119]"
                            />
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-4">
                            <div className="rounded-[10px] bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-[#8b8b8b]">Open: </span>
                                <span className="font-semibold text-[#070709] dark:text-slate-200">
                                    {formatInr(open)}
                                </span>
                            </div>
                            <div className="rounded-[10px] bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-[#8b8b8b]">Prev Cls: </span>
                                <span className="font-semibold text-[#070709] dark:text-slate-200">
                                    {formatInr(stock.previousClose)}
                                </span>
                            </div>
                            <div className="rounded-[10px] bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-[#8b8b8b]">Prev High: </span>
                                <span className="font-semibold text-[#070709] dark:text-slate-200">
                                    {stock.prevHigh ? formatInr(stock.prevHigh) : "—"}
                                </span>
                            </div>
                            <div className="rounded-[10px] bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-[#8b8b8b]">Prev Low: </span>
                                <span className="font-semibold text-[#070709] dark:text-slate-200">
                                    {stock.prevLow ? formatInr(stock.prevLow) : "—"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 5-Factor Confluence Breakdown */}
                <div className="mt-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#60606c] dark:text-slate-300">
                            Weighted Confluence Breakdown
                        </h3>
                        <span className="text-xs text-[#60606c] dark:text-slate-400">
                            {stock.thesis}
                        </span>
                    </div>

                    <div className="space-y-2">
                        {stock.factors.map((f) => (
                            <div
                                key={f.key}
                                className="rounded-[12px] bg-[#f5f5f5] p-3.5 dark:bg-[#111622]"
                            >
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-[#070709] dark:text-white">
                                            {f.label}
                                        </span>
                                        <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] text-[#60606c] dark:bg-[#1d2536] dark:text-slate-300">
                                            {f.weightPct}% wt
                                        </span>
                                    </div>
                                    <div className="font-mono text-xs font-semibold text-[#070709] tabular-nums dark:text-white">
                                        +{f.weightedPoints.toFixed(1)} pts{" "}
                                        <span className="text-[#8b8b8b]">
                                            ({f.rawScore}/100)
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white dark:bg-[#1d2638]">
                                    <div
                                        style={{ width: `${f.rawScore}%` }}
                                        className={`h-full rounded-full ${getFactorBarColor(
                                            f.rawScore
                                        )}`}
                                    />
                                </div>
                                <p className="mt-1.5 text-[11px] text-[#60606c] dark:text-slate-400">
                                    {f.explanation}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Modal Footer Actions */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e5e5ed] pt-4 dark:border-[#1f2839]">
                    <button
                        type="button"
                        onClick={() => onToggleWatchlist(stock.symbol)}
                        className={`letters-pill-ghost h-9 gap-1.5 px-4 text-xs ${
                            isWatched
                                ? "border-[#070709] bg-[#d7e6f5] text-[#070709] dark:border-[#2597d0]/40 dark:bg-[#2597d0]/20 dark:text-sky-300"
                                : "border-[#bebecc] text-[#60606c] dark:border-[#263044] dark:text-slate-200"
                        }`}
                    >
                        <span className="text-[#2597d0]">{isWatched ? "★" : "☆"}</span>
                        <span>{isWatched ? "Watchlisted" : "Add to Watchlist"}</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={`/heatmap?sector=${encodeURIComponent(stock.sectorId)}`}
                            className="letters-pill-ghost h-9 border-[#bebecc] px-4 text-xs text-[#070709] dark:border-[#263044] dark:text-slate-200"
                        >
                            Sector Heatmap →
                        </Link>
                        <a
                            href={tradingViewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="letters-pill-cta h-9 px-4 text-xs"
                        >
                            Open TradingView Chart ↗
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
