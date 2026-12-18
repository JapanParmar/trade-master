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
        return "border-[#2597d0]/40 bg-[#d7e6f5]/60 text-[#070709] dark:border-[#2597d0]/40 dark:bg-[#2597d0]/20 dark:text-sky-300";
    }
    if (rf >= 1.5) {
        return "border-emerald-300/80 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300";
    }
    return "border-[#e5e5ed] bg-[#f5f5f5] text-[#60606c] dark:border-slate-600/50 dark:bg-slate-700/30 dark:text-slate-300";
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
                eyebrow="03 · Institutional Activity Radar"
                title="Market Pulse"
                subtitle="Discover active NSE stocks ranked live by R-Factor expansion, relative volume surge, and directional smart-money positioning."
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
                    <section className="letters-card space-y-4 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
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
                                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                            pulseTab === tab
                                                ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                                                : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                                        }`}
                                    >
                                        {tab === "ALL" ? "All Live Movers" : tab}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 text-xs font-medium">
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                                    ▲ {bullCount} Bullish
                                </span>
                                <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                                    ▼ {bearCount} Bearish
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5ed] pt-3.5 dark:border-[#1c2434]">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Filter ticker or sector..."
                                className="h-9 w-60 rounded-[12px] border border-[#e5e5ed] bg-[#f5f5f5] px-3 text-xs font-medium text-[#070709] placeholder:text-[#8b8b8b] focus:border-[#070709] focus:bg-white focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-white"
                            />

                            <div className="flex flex-wrap items-center gap-3">
                                <div className="inline-flex h-9 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]">
                                    {(["All", "Bullish", "Bearish"] as const).map((b) => (
                                        <button
                                            key={b}
                                            type="button"
                                            onClick={() => setBiasFilter(b)}
                                            className={`h-full rounded-full px-3 text-xs font-medium transition-all ${
                                                biasFilter === b
                                                    ? "bg-[#070709] text-white dark:bg-white dark:text-[#070709]"
                                                    : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
                                            }`}
                                        >
                                            {b}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-2.5 rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3.5 py-1.5 dark:border-[#253044] dark:bg-[#131823]">
                                    <span className="font-mono text-[11px] font-medium text-[#60606c] dark:text-slate-400">
                                        Min R.Factor: {minRFactor.toFixed(1)}
                                    </span>
                                    <input
                                        type="range"
                                        min={0}
                                        max={3.0}
                                        step={0.2}
                                        value={minRFactor}
                                        onChange={(e) => setMinRFactor(Number(e.target.value))}
                                        className="w-24 accent-[#2597d0]"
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
                                        className="letters-card p-6 transition-transform duration-150 hover:-translate-y-0.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="rounded-full bg-[#f5f5f5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#60606c] dark:bg-[#192132] dark:text-slate-300">
                                                        #{idx + 1}
                                                    </span>
                                                    <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#070709] dark:text-white">
                                                        {item.symbol}
                                                    </span>
                                                    <span className="rounded-full border border-[#e5e5ed] px-2 py-0.5 text-[10px] font-medium text-[#60606c] dark:border-[#253044] dark:text-slate-400">
                                                        {item.sectorName}
                                                    </span>
                                                </div>
                                                <p className="mt-1 truncate text-xs text-[#8b8b8b]">
                                                    {item.name}
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                <div className="text-[10px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                                    R.Factor
                                                </div>
                                                <span
                                                    className={`mt-0.5 inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${getRFactorBadge(
                                                        item.rFactor
                                                    )}`}
                                                >
                                                    {item.rFactor.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#f5f5f5] dark:bg-[#1b2333]">
                                            <div
                                                style={{ width: `${item.positionStrength}%` }}
                                                className={`h-full rounded-full ${
                                                    isBull ? "bg-emerald-600" : "bg-rose-500"
                                                }`}
                                            />
                                        </div>

                                        <div className="mt-4 flex items-baseline justify-between border-y border-[#e5e5ed] py-3 dark:border-[#1c2434]">
                                            <div className="flex items-baseline gap-2 font-mono">
                                                <span className="text-sm font-semibold text-[#070709] tabular-nums dark:text-white">
                                                    {formatInr(item.ltp)}
                                                </span>
                                                <span
                                                    className={`text-xs font-semibold tabular-nums ${
                                                        item.changePercent >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.changePercent >= 0 ? "+" : ""}
                                                    {item.changePercent.toFixed(2)}%
                                                </span>
                                            </div>
                                            <span className="font-mono text-xs font-semibold text-[#2597d0] tabular-nums">
                                                {item.rvol.toFixed(2)}x Vol
                                            </span>
                                        </div>

                                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                                            <span
                                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getOiBadgeClasses(
                                                    item.oiBuildup
                                                )}`}
                                            >
                                                {item.activityTag}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`font-mono text-xs font-semibold tabular-nums ${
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
                                                    className="rounded-full border border-[#bebecc] bg-white px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#070709] hover:border-[#070709] dark:border-[#263044] dark:bg-[#141b29] dark:text-slate-200"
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
