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
    { label: "Accumulation", value: "Accumulation" },
    { label: "Reversal Radar", value: "Spring Reversal" },
    { label: "Breakdown", value: "Breakdown" },
    { label: "Distribution", value: "Distribution" },
];

function getStructureStyle(label: InsiderStructureLabel): string {
    switch (label) {
        case "Breakout":
            return "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300";
        case "Accumulation":
            return "border-[#2597d0]/40 bg-[#d7e6f5]/60 text-[#070709] dark:border-[#2597d0]/40 dark:bg-[#2597d0]/15 dark:text-sky-300";
        case "Spring Reversal":
            return "border-[#bebecc] bg-[#f5f5f5] text-[#070709] dark:border-slate-600/40 dark:bg-slate-800 dark:text-slate-200";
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
                eyebrow="04 · Defined Entry & Risk Levels"
                title="Insider Strategy"
                subtitle="Execute structured Price + Volume + R-Factor confluence setups with clear Trigger, Target, and Stop-Loss price levels."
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

                    <section className="letters-card flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            {STRUCTURE_FILTERS.map((sf) => (
                                <button
                                    key={sf.value}
                                    type="button"
                                    onClick={() => setStructureFilter(sf.value)}
                                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                        structureFilter === sf.value
                                            ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                                            : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                                    }`}
                                >
                                    {sf.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="inline-flex h-9 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]">
                                {(["ALL", "Long", "Short"] as const).map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        onClick={() => setDirectionFilter(d)}
                                        className={`h-full rounded-full px-3 text-xs font-medium transition-colors ${
                                            directionFilter === d
                                                ? "bg-[#070709] text-white dark:bg-white dark:text-[#070709]"
                                                : "text-[#60606c] dark:text-slate-400"
                                        }`}
                                    >
                                        {d === "ALL" ? "Both" : d}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3.5 py-1.5 dark:border-[#253044] dark:bg-[#131823]">
                                <span className="text-[11px] font-medium text-[#60606c] dark:text-slate-400">
                                    Min Score: {minScore}
                                </span>
                                <input
                                    type="range"
                                    min={0}
                                    max={90}
                                    step={5}
                                    value={minScore}
                                    onChange={(e) => setMinScore(Number(e.target.value))}
                                    className="w-24 accent-[#2597d0]"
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
                        <section className="letters-card overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-[#e5e5ed] bg-[#f5f5f5] text-[11px] font-medium uppercase tracking-wider text-[#60606c] dark:border-[#20293a] dark:bg-[#111622] dark:text-slate-400">
                                            <th className="py-3.5 pl-5 pr-3">Stock</th>
                                            <th className="px-3 py-3.5">Structure</th>
                                            <th className="px-3 py-3.5 text-right">R.Factor</th>
                                            <th className="px-3 py-3.5 text-right">LTP</th>
                                            <th className="px-3 py-3.5 text-right">Price %</th>
                                            <th className="px-3 py-3.5 text-right">Vol Growth</th>
                                            <th className="px-3 py-3.5 text-right">Entry / SL / Tgt</th>
                                            <th className="px-3 py-3.5 text-right">Score</th>
                                            <th className="py-3.5 pl-3 pr-5 text-right">Chart</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#e5e5ed] dark:divide-[#1a2232]">
                                        {filtered.map((item) => (
                                            <tr
                                                key={item.symbol}
                                                className="hover:bg-[#f5f5f5]/70 dark:hover:bg-[#121824]"
                                            >
                                                <td className="py-3.5 pl-5 pr-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <span
                                                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ${
                                                                item.direction === "Long"
                                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                            }`}
                                                        >
                                                            {item.direction === "Long" ? "▲" : "▼"}
                                                        </span>
                                                        <div>
                                                            <div className="font-display text-[13px] font-semibold text-[#070709] dark:text-white">
                                                                {item.symbol}{" "}
                                                                <span className="font-ui text-[11px] font-normal text-[#8b8b8b]">
                                                                    · {item.sectorName}
                                                                </span>
                                                            </div>
                                                            <div className="max-w-[240px] truncate text-[11px] text-[#60606c] dark:text-slate-400">
                                                                {item.rationale}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStructureStyle(
                                                            item.structureLabel
                                                        )}`}
                                                    >
                                                        {item.structureLabel}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3.5 text-right font-mono font-semibold text-[#2597d0] tabular-nums">
                                                    {item.rFactor.toFixed(2)}
                                                </td>
                                                <td className="px-3 py-3.5 text-right font-mono font-semibold text-[#070709] tabular-nums dark:text-white">
                                                    {formatInr(item.ltp)}
                                                </td>
                                                <td
                                                    className={`px-3 py-3.5 text-right font-mono font-semibold tabular-nums ${
                                                        item.priceChangePct >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.priceChangePct >= 0 ? "+" : ""}
                                                    {item.priceChangePct.toFixed(2)}%
                                                </td>
                                                <td
                                                    className={`px-3 py-3.5 text-right font-mono font-semibold tabular-nums ${
                                                        item.volumeGrowthPct >= 50
                                                            ? "text-[#2597d0]"
                                                            : "text-[#60606c] dark:text-slate-300"
                                                    }`}
                                                >
                                                    {item.volumeGrowthPct >= 0 ? "+" : ""}
                                                    {item.volumeGrowthPct}%
                                                </td>
                                                <td className="px-3 py-3.5 text-right font-mono text-[11px] tabular-nums">
                                                    <div className="font-semibold text-[#070709] dark:text-slate-200">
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
                                                <td className="px-3 py-3.5 text-right">
                                                    <ScoreBadge score={item.confluenceScore} />
                                                </td>
                                                <td className="py-3.5 pl-3 pr-5 text-right">
                                                    <a
                                                        href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
                                                            `NSE:${item.symbol}`
                                                        )}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="letters-pill-cta px-3 py-1 font-mono text-[11px]"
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
