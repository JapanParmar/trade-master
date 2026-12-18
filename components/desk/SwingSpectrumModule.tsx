"use client";

import React, { useMemo, useState } from "react";
import CustomLookupBar from "@/components/CustomLookupBar";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskFeedHeader from "@/components/desk/DeskFeedHeader";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import ScoreBadge from "@/components/scanner/ScoreBadge";
import { formatInr } from "@/components/scanner/scannerStyles";
import {
    buildLiveSwingSetups,
    type SwingBarrierType,
    type SwingSpectrumItem,
} from "@/lib/tradingDeskLive";
import { useLiveNseFeed } from "@/lib/useLiveNseFeed";

const BARRIER_OPTIONS: Array<"ALL" | SwingBarrierType> = [
    "ALL",
    "20D High Breakout",
    "Multi-Week Range Breakout",
    "SMA20 Trend Reclaim",
    "Resistance Test",
    "20D Low Breakdown",
];

function getBarrierStyle(type: SwingBarrierType): string {
    switch (type) {
        case "20D High Breakout":
            return "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300";
        case "Multi-Week Range Breakout":
            return "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300";
        case "SMA20 Trend Reclaim":
            return "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300";
        case "Resistance Test":
            return "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300";
        case "20D Low Breakdown":
            return "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300";
    }
}

export default function SwingSpectrumModule() {
    const feed = useLiveNseFeed();
    const [barrierFilter, setBarrierFilter] =
        useState<"ALL" | SwingBarrierType>("ALL");
    const [directionFilter, setDirectionFilter] = useState<
        "All" | "Bullish" | "Bearish"
    >("All");
    const [minTrend, setMinTrend] = useState(65);

    const allSetups = useMemo<SwingSpectrumItem[]>(() => {
        if (feed.quotes.length === 0) return [];
        return buildLiveSwingSetups(feed.quotes);
    }, [feed.quotes]);

    const filtered = useMemo(() => {
        return allSetups.filter((item) => {
            if (item.trendStrength < minTrend) return false;
            if (barrierFilter !== "ALL" && item.barrierType !== barrierFilter) {
                return false;
            }
            if (directionFilter !== "All" && item.direction !== directionFilter) {
                return false;
            }
            return true;
        });
    }, [allSetups, barrierFilter, directionFilter, minTrend]);

    return (
        <div className="space-y-5">
            <DeskFeedHeader
                eyebrow="06 · TradeFinder Breakout & Reversal Radar"
                title="Swing Spectrum"
                subtitle="Find BO stocks, reversal stocks, and broader trend breaks across 20-day highs/lows and SMA20 barriers."
                wsStatus={feed.wsStatus}
                hasQuotes={feed.quotes.length > 0}
                tickCount={feed.tickCount}
                lastUpdatedMs={feed.lastUpdatedMs}
                onRefresh={() => void feed.refresh()}
            />

            {feed.isInitialLoading ? (
                <DeskSkeleton rows={6} />
            ) : feed.hasError && feed.quotes.length === 0 ? (
                <DeskEmptyState
                    title="Unable to reach live Yahoo Finance feed"
                    description="Check your network connection and retry to stream live 20D swing barrier breakouts."
                    onReset={() => void feed.refresh()}
                />
            ) : (
                <>
                    <CustomLookupBar
                        customSymbols={feed.customSymbols}
                        onAdd={feed.addCustomSymbol}
                        onRemove={feed.removeCustomSymbol}
                    />

                    <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-[#222b3c] dark:bg-[#0d1118]">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {BARRIER_OPTIONS.map((opt) => (
                                <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setBarrierFilter(opt)}
                                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                                        barrierFilter === opt
                                            ? "border-emerald-500 bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                            : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                                    }`}
                                >
                                    {opt === "ALL" ? "All Barriers" : opt}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                                {(["All", "Bullish", "Bearish"] as const).map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        onClick={() => setDirectionFilter(d)}
                                        className={`h-full rounded-lg px-2.5 text-xs font-extrabold ${
                                            directionFilter === d
                                                ? "bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                : "text-slate-600 dark:text-slate-400"
                                        }`}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-[#253044] dark:bg-[#131823]">
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                    Trend Strength: {minTrend}+
                                </span>
                                <input
                                    type="range"
                                    min={0}
                                    max={90}
                                    step={5}
                                    value={minTrend}
                                    onChange={(e) => setMinTrend(Number(e.target.value))}
                                    className="w-24 accent-emerald-500"
                                />
                            </div>
                        </div>
                    </section>

                    {filtered.length === 0 ? (
                        <DeskEmptyState
                            title="No swing barrier breakouts match filters"
                            onReset={() => {
                                setBarrierFilter("ALL");
                                setDirectionFilter("All");
                                setMinTrend(0);
                            }}
                        />
                    ) : (
                        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {filtered.map((item) => {
                                const isBull = item.direction === "Bullish";
                                return (
                                    <article
                                        key={item.symbol}
                                        className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span
                                                            className={`rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${getBarrierStyle(
                                                                item.barrierType
                                                            )}`}
                                                        >
                                                            {item.barrierType}
                                                        </span>
                                                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-cyan-700 dark:text-cyan-300">
                                                            RF {item.rFactor.toFixed(2)}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-display mt-2 truncate text-base font-extrabold text-slate-950 dark:text-white">
                                                        {item.symbol}{" "}
                                                        <span className="text-xs font-semibold text-slate-400">
                                                            · {item.sectorName}
                                                        </span>
                                                    </h3>
                                                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                                        {item.name}
                                                    </p>
                                                </div>

                                                <ScoreBadge score={item.trendStrength} />
                                            </div>

                                            <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 font-mono text-xs dark:border-[#1f2839] dark:bg-[#111622]">
                                                <div>
                                                    <div className="text-[9.5px] font-bold uppercase text-slate-400">
                                                        LTP
                                                    </div>
                                                    <div className="mt-0.5 font-extrabold text-slate-950 tabular-nums dark:text-white">
                                                        {formatInr(item.ltp)}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[9.5px] font-bold uppercase text-slate-400">
                                                        Barrier
                                                    </div>
                                                    <div className="mt-0.5 font-bold text-slate-700 tabular-nums dark:text-slate-200">
                                                        {formatInr(item.barrierLevel)}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[9.5px] font-bold uppercase text-slate-400">
                                                        Break %
                                                    </div>
                                                    <div
                                                        className={`mt-0.5 font-extrabold tabular-nums ${
                                                            isBull
                                                                ? "text-emerald-700 dark:text-emerald-400"
                                                                : "text-rose-600 dark:text-rose-400"
                                                        }`}
                                                    >
                                                        {item.breakoutDistancePct >= 0
                                                            ? "+"
                                                            : ""}
                                                        {item.breakoutDistancePct.toFixed(2)}%
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 font-mono text-[11px] font-bold tabular-nums dark:border-[#1c2434]">
                                            <span className="text-emerald-700 dark:text-emerald-400">
                                                Tgt {formatInr(item.swingTarget)}
                                            </span>
                                            <span className="text-rose-600 dark:text-rose-400">
                                                SL {formatInr(item.stopLoss)}
                                            </span>
                                            <a
                                                href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
                                                    `NSE:${item.symbol}`
                                                )}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-extrabold text-slate-700 hover:border-emerald-500 dark:border-[#263044] dark:bg-[#141b29] dark:text-slate-200"
                                            >
                                                Chart ↗
                                            </a>
                                        </div>
                                    </article>
                                );
                            })}
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
