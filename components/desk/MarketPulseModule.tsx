"use client";

import React, { useMemo, useState } from "react";
import CustomLookupBar from "@/components/CustomLookupBar";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskFeedHeader from "@/components/desk/DeskFeedHeader";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import { formatInr, getOiBadgeClasses } from "@/components/scanner/scannerStyles";
import {
    buildLiveMarketPulse,
    type MarketPulseItem,
} from "@/lib/tradingDeskLive";
import { useLiveNseFeed } from "@/lib/useLiveNseFeed";

const inrFmt = new Intl.NumberFormat("en-IN");

type PulseTab = "ALL" | "Intraday Boost" | "High Powered Stock" | "Short Squeeze Impulse";

function getRFactorBadge(rf: number): string {
    if (rf >= 2.2) {
        return "border-cyan-400/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300";
    }
    if (rf >= 1.5) {
        return "border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    }
    return "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600/50 dark:bg-slate-700/30 dark:text-slate-300";
}

export default function MarketPulseModule() {
    const feed = useLiveNseFeed();
    const [pulseTab, setPulseTab] = useState<PulseTab>("ALL");
    const [biasFilter, setBiasFilter] = useState<"All" | "Bullish" | "Bearish">("All");
    const [minRFactor, setMinRFactor] = useState(1.2);
    const [search, setSearch] = useState("");

    const allItems = useMemo<MarketPulseItem[]>(() => {
        if (feed.quotes.length === 0) return [];
        return buildLiveMarketPulse(feed.quotes);
    }, [feed.quotes]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allItems.filter((item) => {
            if (item.rFactor < minRFactor) return false;
            if (pulseTab !== "ALL" && item.activityTag !== pulseTab) return false;
            if (biasFilter !== "All" && item.bias !== biasFilter) return false;
            if (
                q &&
                !item.symbol.toLowerCase().includes(q) &&
                !item.name.toLowerCase().includes(q) &&
                !item.sectorName.toLowerCase().includes(q)
            ) {
                return false;
            }
            return true;
        });
    }, [allItems, pulseTab, biasFilter, minRFactor, search]);

    const bullCount = allItems.filter((i) => i.bias === "Bullish" && i.rFactor >= 1.5).length;
    const bearCount = allItems.filter((i) => i.bias === "Bearish" && i.rFactor >= 1.5).length;

    return (
        <div className="space-y-5">
            <DeskFeedHeader
                eyebrow="03 · TradeFinder Institutional Radar"
                title="Market Pulse"
                subtitle="Find hot stocks in the live NSE market ranked by R-Factor, volume expansion, and smart-money position building."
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
                    description="Check your network connection and retry to stream live NSE quotes."
                    onReset={() => void feed.refresh()}
                />
            ) : (
                <>
                    <CustomLookupBar
                        customSymbols={feed.customSymbols}
                        onAdd={feed.addCustomSymbol}
                        onRemove={feed.removeCustomSymbol}
                    />

                    {/* Strategy Tabs + Filters */}
                    <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                    [
                                        "ALL",
                                        "High Powered Stock",
                                        "Intraday Boost",
                                        "Short Squeeze Impulse",
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setPulseTab(tab)}
                                        className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                                            pulseTab === tab
                                                ? "border-cyan-500/40 bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                                        }`}
                                    >
                                        {tab === "ALL" ? "All Live Movers" : tab}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 text-xs font-extrabold">
                                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                                    ▲ {bullCount} Hot Bullish
                                </span>
                                <span className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                                    ▼ {bearCount} Hot Bearish
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/70 pt-3 dark:border-[#1c2434]">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search ticker or sector..."
                                className="h-9 w-56 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-white"
                            />

                            <div className="flex flex-wrap items-center gap-2.5">
                                <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                                    {(["All", "Bullish", "Bearish"] as const).map((b) => (
                                        <button
                                            key={b}
                                            type="button"
                                            onClick={() => setBiasFilter(b)}
                                            className={`h-full rounded-lg px-2.5 text-xs font-extrabold transition-all ${
                                                biasFilter === b
                                                    ? "bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                                            }`}
                                        >
                                            {b}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-[#253044] dark:bg-[#131823]">
                                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                        Min R.Factor: {minRFactor.toFixed(1)}
                                    </span>
                                    <input
                                        type="range"
                                        min={0}
                                        max={3.0}
                                        step={0.2}
                                        value={minRFactor}
                                        onChange={(e) => setMinRFactor(Number(e.target.value))}
                                        className="w-24 accent-emerald-500"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {filtered.length === 0 ? (
                        <DeskEmptyState
                            title="No stocks match Market Pulse filters"
                            onReset={() => {
                                setPulseTab("ALL");
                                setBiasFilter("All");
                                setMinRFactor(0);
                                setSearch("");
                            }}
                        />
                    ) : (
                        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {filtered.map((item, idx) => {
                                const isBull = item.bias === "Bullish";
                                return (
                                    <article
                                        key={item.symbol}
                                        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-cyan-500/40 sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-slate-600 dark:bg-[#192132] dark:text-slate-300">
                                                        #{idx + 1}
                                                    </span>
                                                    <span className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                                        {item.symbol}
                                                    </span>
                                                    <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:border-[#253044] dark:text-slate-400">
                                                        {item.sectorName}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                                                    {item.name}
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                                    R.Factor
                                                </div>
                                                <span
                                                    className={`mt-0.5 inline-flex rounded-lg border px-2 py-0.5 font-mono text-sm font-extrabold tabular-nums ${getRFactorBadge(
                                                        item.rFactor
                                                    )}`}
                                                >
                                                    {item.rFactor.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1b2333]">
                                            <div
                                                style={{ width: `${item.positionStrength}%` }}
                                                className={`h-full rounded-full ${
                                                    isBull ? "bg-emerald-500" : "bg-rose-500"
                                                }`}
                                            />
                                        </div>

                                        <div className="mt-3.5 flex items-baseline justify-between border-y border-slate-200/70 py-2.5 dark:border-[#1c2434]">
                                            <div className="flex items-baseline gap-2 font-mono">
                                                <span className="text-sm font-extrabold text-slate-950 tabular-nums dark:text-white">
                                                    {formatInr(item.ltp)}
                                                </span>
                                                <span
                                                    className={`text-xs font-extrabold tabular-nums ${
                                                        item.changePercent >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.changePercent >= 0 ? "+" : ""}
                                                    {item.changePercent.toFixed(2)}%
                                                </span>
                                            </div>
                                            <span className="font-mono text-xs font-extrabold text-amber-600 tabular-nums dark:text-amber-300">
                                                {item.rvol.toFixed(2)}x Vol
                                            </span>
                                        </div>

                                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                            <span
                                                className={`rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${getOiBadgeClasses(
                                                    item.oiBuildup
                                                )}`}
                                            >
                                                {item.activityTag}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`font-mono text-xs font-extrabold tabular-nums ${
                                                        item.netFlowCr >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.netFlowCr >= 0 ? "+" : "-"}₹
                                                    {inrFmt.format(Math.abs(item.netFlowCr))} Cr
                                                </span>
                                                <a
                                                    href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
                                                        `NSE:${item.symbol}`
                                                    )}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-slate-700 hover:border-emerald-500 dark:border-[#263044] dark:bg-[#141b29] dark:text-slate-200"
                                                >
                                                    Chart ↗
                                                </a>
                                            </div>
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
