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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-6"
            onClick={onClose}
        >
            <div
                className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#263147] dark:bg-[#0d1119]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-[#1f2839]">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-700 dark:bg-[#192132] dark:text-slate-300">
                                Rank #{stock.rank}
                            </span>
                            <span
                                className={`rounded-md px-2 py-0.5 text-xs font-extrabold uppercase ${
                                    stock.direction === "Long"
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                }`}
                            >
                                {stock.direction} Setup
                            </span>
                            <span className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600 dark:border-[#253044] dark:text-slate-300">
                                {stock.sectorName}
                            </span>
                        </div>
                        <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                            {stock.symbol}{" "}
                            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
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
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-sm font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-950 dark:border-[#263044] dark:text-slate-400 dark:hover:bg-[#192132] dark:hover:text-white"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Price & Intraday Range Structure */}
                <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-[#1f2839] dark:bg-[#121723]">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                {formatInr(stock.ltp)}
                            </span>
                            <span
                                className={`font-mono text-sm font-extrabold tabular-nums ${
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
                                className={`rounded border px-2 py-0.5 text-[11px] font-bold ${getOiBadgeClasses(
                                    stock.oiBuildup
                                )}`}
                            >
                                {stock.oiBuildup}
                            </span>
                            <span
                                className={`rounded border px-2 py-0.5 text-[11px] font-bold ${getStructureBadgeClasses(
                                    stock.structureStatus
                                )}`}
                            >
                                {stock.structureStatus}
                            </span>
                        </div>
                    </div>

                    {/* Visual Intraday Day Range Slider */}
                    <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            <span>Day Low: {formatInr(low)}</span>
                            <span>Range Position: {Math.round(ltpPosPct)}%</span>
                            <span>Day High: {formatInr(high)}</span>
                        </div>
                        <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#1e2738]">
                            <div
                                style={{
                                    left: `${Math.min(openPosPct, ltpPosPct)}%`,
                                    width: `${Math.max(4, Math.abs(ltpPosPct - openPosPct))}%`,
                                }}
                                className={`absolute top-0 h-full rounded-full ${
                                    isPositive ? "bg-emerald-500/60" : "bg-rose-500/60"
                                }`}
                            />
                            {/* Open marker */}
                            <div
                                style={{ left: `${openPosPct}%` }}
                                title={`Open: ${formatInr(open)}`}
                                className="absolute -top-0.5 h-3.5 w-0.5 -translate-x-1/2 bg-slate-500 dark:bg-slate-300"
                            />
                            {/* LTP marker */}
                            <div
                                style={{ left: `${ltpPosPct}%` }}
                                title={`LTP: ${formatInr(stock.ltp)}`}
                                className="absolute -top-1 h-4.5 w-2 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-500 shadow dark:border-[#0d1119]"
                            />
                        </div>
                        <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-4">
                            <div className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-slate-400">Open: </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {formatInr(open)}
                                </span>
                            </div>
                            <div className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-slate-400">Prev Cls: </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {formatInr(stock.previousClose)}
                                </span>
                            </div>
                            <div className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-slate-400">Prev High: </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {stock.prevHigh ? formatInr(stock.prevHigh) : "—"}
                                </span>
                            </div>
                            <div className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0d1118]">
                                <span className="text-slate-400">Prev Low: </span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {stock.prevLow ? formatInr(stock.prevLow) : "—"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 5-Factor Confluence Breakdown */}
                <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                            Weighted Confluence Breakdown
                        </h3>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {stock.thesis}
                        </span>
                    </div>

                    <div className="space-y-2">
                        {stock.factors.map((f) => (
                            <div
                                key={f.key}
                                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-[#1e2738] dark:bg-[#111622]"
                            >
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="font-extrabold text-slate-900 dark:text-white">
                                            {f.label}
                                        </span>
                                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-[#1d2536] dark:text-slate-300">
                                            {f.weightPct}% wt
                                        </span>
                                    </div>
                                    <div className="font-mono text-xs font-extrabold text-slate-950 tabular-nums dark:text-white">
                                        +{f.weightedPoints.toFixed(1)} pts{" "}
                                        <span className="text-slate-400">
                                            ({f.rawScore}/100)
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1d2638]">
                                    <div
                                        style={{ width: `${f.rawScore}%` }}
                                        className={`h-full rounded-full ${getFactorBarColor(
                                            f.rawScore
                                        )}`}
                                    />
                                </div>
                                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                                    {f.explanation}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Modal Footer Actions */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/80 pt-4 dark:border-[#1f2839]">
                    <button
                        type="button"
                        onClick={() => onToggleWatchlist(stock.symbol)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-extrabold transition-colors ${
                            isWatched
                                ? "border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-200 dark:hover:bg-[#1b2230]"
                        }`}
                    >
                        <span>{isWatched ? "★ Watchlisted" : "☆ Add to Watchlist"}</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={`/heatmap?sector=${encodeURIComponent(stock.sectorId)}`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-extrabold text-slate-800 transition-colors hover:bg-slate-50 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-200 dark:hover:bg-[#1b2230]"
                        >
                            <span>Sector Heatmap →</span>
                        </Link>
                        <a
                            href={tradingViewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-950 px-4 text-xs font-extrabold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                        >
                            <span>Open TradingView Chart ↗</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
