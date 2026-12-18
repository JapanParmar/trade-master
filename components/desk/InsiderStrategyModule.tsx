"use client";

import React, { useMemo, useState } from "react";
import CustomLookupBar from "@/components/CustomLookupBar";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskFeedHeader from "@/components/desk/DeskFeedHeader";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import ScoreBadge from "@/components/scanner/ScoreBadge";
import { formatInr } from "@/components/scanner/scannerStyles";
import {
    buildLiveInsiderSetups,
    type InsiderSetupItem,
    type InsiderStructureLabel,
} from "@/lib/tradingDeskLive";
import { useLiveNseFeed } from "@/lib/useLiveNseFeed";

const STRUCTURE_FILTERS: Array<{ label: string; value: "ALL" | InsiderStructureLabel }> = [
    { label: "All Strategies", value: "ALL" },
    { label: "Breakout Beacon", value: "Breakout" },
    { label: "Contraction / Accum.", value: "Accumulation" },
    { label: "Reversal Radar", value: "Spring Reversal" },
    { label: "Breakdown", value: "Breakdown" },
    { label: "Distribution", value: "Distribution" },
];

function getStructureStyle(label: InsiderStructureLabel): string {
    switch (label) {
        case "Breakout":
            return "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300";
        case "Accumulation":
            return "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300";
        case "Spring Reversal":
            return "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300";
        case "Breakdown":
            return "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300";
        case "Distribution":
            return "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300";
    }
}

export default function InsiderStrategyModule() {
    const feed = useLiveNseFeed();
    const [structureFilter, setStructureFilter] =
        useState<"ALL" | InsiderStructureLabel>("ALL");
    const [directionFilter, setDirectionFilter] = useState<"ALL" | "Long" | "Short">(
        "ALL"
    );
    const [minScore, setMinScore] = useState(65);

    const allSetups = useMemo<InsiderSetupItem[]>(() => {
        if (feed.quotes.length === 0) return [];
        return buildLiveInsiderSetups(feed.quotes);
    }, [feed.quotes]);

    const filtered = useMemo(() => {
        return allSetups.filter((item) => {
            if (item.confluenceScore < minScore) return false;
            if (structureFilter !== "ALL" && item.structureLabel !== structureFilter) {
                return false;
            }
            if (directionFilter !== "ALL" && item.direction !== directionFilter) {
                return false;
            }
            return true;
        });
    }, [allSetups, structureFilter, directionFilter, minScore]);

    return (
        <div className="space-y-5">
            <DeskFeedHeader
                eyebrow="04 · TradeFinder Defined Entry & Exit"
                title="Insider Strategy"
                subtitle="Trade without confusion using structured Price + Volume + R-Factor confluence with explicit Trigger, Target, and Stop Loss."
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
                    description="Check your network connection and retry to stream live NSE setups."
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
                            {STRUCTURE_FILTERS.map((sf) => (
                                <button
                                    key={sf.value}
                                    type="button"
                                    onClick={() => setStructureFilter(sf.value)}
                                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                                        structureFilter === sf.value
                                            ? "border-emerald-500 bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                            : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                                    }`}
                                >
                                    {sf.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                                {(["ALL", "Long", "Short"] as const).map((d) => (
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
                                        {d === "ALL" ? "Both" : d}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-[#253044] dark:bg-[#131823]">
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                    Min Score: {minScore}
                                </span>
                                <input
                                    type="range"
                                    min={0}
                                    max={90}
                                    step={5}
                                    value={minScore}
                                    onChange={(e) => setMinScore(Number(e.target.value))}
                                    className="w-24 accent-emerald-500"
                                />
                            </div>
                        </div>
                    </section>

                    {filtered.length === 0 ? (
                        <DeskEmptyState
                            title="No structural setups match filters"
                            onReset={() => {
                                setStructureFilter("ALL");
                                setDirectionFilter("ALL");
                                setMinScore(0);
                            }}
                        />
                    ) : (
                        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-[#20293a] dark:bg-[#111622] dark:text-slate-400">
                                            <th className="py-3 pl-4 pr-3">Stock</th>
                                            <th className="px-3 py-3">Structure</th>
                                            <th className="px-3 py-3 text-right">R.Factor</th>
                                            <th className="px-3 py-3 text-right">LTP</th>
                                            <th className="px-3 py-3 text-right">Price %</th>
                                            <th className="px-3 py-3 text-right">Vol Growth</th>
                                            <th className="px-3 py-3 text-right">Entry / SL / Tgt</th>
                                            <th className="px-3 py-3 text-right">Score</th>
                                            <th className="py-3 pl-3 pr-4 text-right">Chart</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/70 dark:divide-[#1a2232]">
                                        {filtered.map((item) => (
                                            <tr
                                                key={item.symbol}
                                                className="hover:bg-slate-50/70 dark:hover:bg-[#121824]"
                                            >
                                                <td className="py-3 pl-4 pr-3">
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-extrabold ${
                                                                item.direction === "Long"
                                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                            }`}
                                                        >
                                                            {item.direction === "Long"
                                                                ? "▲"
                                                                : "▼"}
                                                        </span>
                                                        <div>
                                                            <div className="font-display font-extrabold text-slate-950 dark:text-white">
                                                                {item.symbol}{" "}
                                                                <span className="font-sans text-[10px] font-semibold text-slate-400">
                                                                    · {item.sectorName}
                                                                </span>
                                                            </div>
                                                            <div className="max-w-[240px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                                {item.rationale}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <span
                                                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold ${getStructureStyle(
                                                            item.structureLabel
                                                        )}`}
                                                    >
                                                        {item.structureLabel}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3 text-right font-mono font-extrabold text-cyan-700 tabular-nums dark:text-cyan-300">
                                                    {item.rFactor.toFixed(2)}
                                                </td>
                                                <td className="px-3 py-3 text-right font-mono font-extrabold text-slate-950 tabular-nums dark:text-white">
                                                    {formatInr(item.ltp)}
                                                </td>
                                                <td
                                                    className={`px-3 py-3 text-right font-mono font-extrabold tabular-nums ${
                                                        item.priceChangePct >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.priceChangePct >= 0 ? "+" : ""}
                                                    {item.priceChangePct.toFixed(2)}%
                                                </td>
                                                <td
                                                    className={`px-3 py-3 text-right font-mono font-extrabold tabular-nums ${
                                                        item.volumeGrowthPct >= 50
                                                            ? "text-amber-600 dark:text-amber-300"
                                                            : "text-slate-700 dark:text-slate-300"
                                                    }`}
                                                >
                                                    {item.volumeGrowthPct >= 0 ? "+" : ""}
                                                    {item.volumeGrowthPct}%
                                                </td>
                                                <td className="px-3 py-3 text-right font-mono text-[11px] tabular-nums">
                                                    <div className="font-bold text-slate-800 dark:text-slate-200">
                                                        Trg {formatInr(item.triggerLevel)}
                                                    </div>
                                                    <div className="text-[10px]">
                                                        <span className="text-rose-600 dark:text-rose-400">
                                                            SL {formatInr(item.invalidationLevel)}
                                                        </span>{" "}
                                                        ·{" "}
                                                        <span className="text-emerald-700 dark:text-emerald-400">
                                                            Tgt {formatInr(item.targetLevel)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3 text-right">
                                                    <ScoreBadge score={item.confluenceScore} />
                                                </td>
                                                <td className="py-3 pl-3 pr-4 text-right">
                                                    <a
                                                        href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
                                                            `NSE:${item.symbol}`
                                                        )}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex rounded-lg border border-slate-200 bg-slate-950 px-2.5 py-1 font-mono text-[11px] font-extrabold text-white hover:bg-slate-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                    >
                                                        Chart ↗
                                                    </a>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
