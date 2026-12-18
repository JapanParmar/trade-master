"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import CustomLookupBar from "@/components/CustomLookupBar";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskFeedHeader from "@/components/desk/DeskFeedHeader";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import { formatInr, getOiBadgeClasses } from "@/components/scanner/scannerStyles";
import {
    buildLiveSectorScope,
    type SectorScopeItem,
} from "@/lib/tradingDeskLive";
import { useLiveNseFeed } from "@/lib/useLiveNseFeed";

const inrFmt = new Intl.NumberFormat("en-IN");

export default function SectorScopeModule() {
    const feed = useLiveNseFeed();
    const [biasFilter, setBiasFilter] = useState<"All" | "Bullish" | "Bearish">("All");
    const [expandedSectorId, setExpandedSectorId] = useState<string | null>(null);

    const allSectors = useMemo<SectorScopeItem[]>(() => {
        if (feed.quotes.length === 0) return [];
        return buildLiveSectorScope(feed.quotes);
    }, [feed.quotes]);

    const filteredSectors = useMemo(() => {
        if (biasFilter === "All") return allSectors;
        return allSectors.filter((s) => s.bias === biasFilter);
    }, [allSectors, biasFilter]);

    const activeExpandedId =
        expandedSectorId ?? filteredSectors[0]?.sectorId ?? null;

    const maxRFactor = Math.max(
        1,
        ...filteredSectors.map((s) => s.avgRFactor)
    );

    return (
        <div className="space-y-5">
            <DeskFeedHeader
                eyebrow="05 · Sector R-Factor Matrix"
                title="Sector Scope"
                subtitle="Rank live NSE sector leadership by average R-Factor and expand any sector to inspect its strongest advancing stocks."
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
                    description="Check your network connection and retry to stream live sector breadth."
                    onReset={() => void feed.refresh()}
                />
            ) : (
                <>
                    <CustomLookupBar
                        customSymbols={feed.customSymbols}
                        onAdd={feed.addCustomSymbol}
                        onRemove={feed.removeCustomSymbol}
                    />

                    {/* Sector Momentum Histogram */}
                    {filteredSectors.length > 0 && (
                        <section className="letters-card p-5 sm:p-6">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                        Sector Momentum Histogram
                                    </div>
                                    <h2 className="font-display mt-0.5 text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                        Top Sectors by Avg R-Factor
                                    </h2>
                                </div>

                                <div className="inline-flex h-9 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]">
                                    {(["All", "Bullish", "Bearish"] as const).map((b) => (
                                        <button
                                            key={b}
                                            type="button"
                                            onClick={() => setBiasFilter(b)}
                                            className={`h-full rounded-full px-3 text-xs font-medium transition-colors ${
                                                biasFilter === b
                                                    ? "bg-[#070709] text-white dark:bg-white dark:text-[#070709]"
                                                    : "text-[#60606c] dark:text-slate-400"
                                            }`}
                                        >
                                            {b}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                {filteredSectors.slice(0, 12).map((sec) => {
                                    const isBull = sec.bias === "Bullish";
                                    const barPct = Math.round((sec.avgRFactor / maxRFactor) * 100);
                                    const selected = activeExpandedId === sec.sectorId;
                                    return (
                                        <button
                                            key={sec.sectorId}
                                            type="button"
                                            onClick={() => setExpandedSectorId(sec.sectorId)}
                                            className={`rounded-[12px] border p-3 text-left transition-all ${
                                                selected
                                                    ? "border-[#070709] bg-[#d7e6f5]/45 dark:border-[#2597d0]/60 dark:bg-[#131d2b]"
                                                    : "border-[#e5e5ed] bg-[#f5f5f5]/80 hover:border-[#bebecc] dark:border-[#1e2738] dark:bg-[#111622]"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between text-xs font-semibold">
                                                <span className="truncate text-[#070709] dark:text-white">
                                                    {sec.sectorName}
                                                </span>
                                                <span className="font-mono text-[#2597d0]">
                                                    RF {sec.avgRFactor.toFixed(2)}
                                                </span>
                                            </div>
                                            <div className="mt-2 flex items-center gap-2">
                                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white dark:bg-[#1c2536]">
                                                    <div
                                                        style={{ width: `${barPct}%` }}
                                                        className={`h-full rounded-full ${
                                                            isBull ? "bg-[#2597d0]" : "bg-rose-500"
                                                        }`}
                                                    />
                                                </div>
                                                <span
                                                    className={`w-14 text-right font-mono text-[11px] font-semibold tabular-nums ${
                                                        isBull
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {sec.avgChangePct >= 0 ? "+" : ""}
                                                    {sec.avgChangePct.toFixed(2)}%
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {filteredSectors.length === 0 ? (
                        <DeskEmptyState
                            title="No sectors match selected bias"
                            onReset={() => setBiasFilter("All")}
                        />
                    ) : (
                        <section className="space-y-3">
                            {filteredSectors.map((sector, idx) => {
                                const isBull = sector.bias === "Bullish";
                                const isExpanded = activeExpandedId === sector.sectorId;

                                return (
                                    <div
                                        key={sector.sectorId}
                                        className={`letters-card overflow-hidden transition-all ${
                                            isExpanded
                                                ? "border-[#070709]/40 dark:border-[#2597d0]/50"
                                                : ""
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setExpandedSectorId((prev) =>
                                                    prev === sector.sectorId
                                                        ? null
                                                        : sector.sectorId
                                                )
                                            }
                                            aria-expanded={isExpanded}
                                            className="flex w-full flex-col gap-3 p-5 text-left hover:bg-[#f5f5f5]/50 sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:hover:bg-[#111723]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f5] font-mono text-xs font-semibold text-[#070709] dark:bg-[#192132] dark:text-slate-200">
                                                    #{idx + 1}
                                                </span>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#070709] dark:text-white">
                                                            {sector.sectorName}
                                                        </h2>
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                                                isBull
                                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                            }`}
                                                        >
                                                            {sector.advancers}A / {sector.decliners}D
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 font-mono text-[11px] text-[#60606c] dark:text-slate-400">
                                                        Avg R-Factor:{" "}
                                                        <span className="font-semibold text-[#2597d0]">
                                                            {sector.avgRFactor.toFixed(2)}
                                                        </span>{" "}
                                                        · {sector.stocks.length} stocks
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-5 font-mono text-xs font-semibold tabular-nums">
                                                <div>
                                                    <div className="text-[10px] uppercase text-[#8b8b8b]">
                                                        Avg %
                                                    </div>
                                                    <div
                                                        className={
                                                            isBull
                                                                ? "text-emerald-700 dark:text-emerald-400"
                                                                : "text-rose-600 dark:text-rose-400"
                                                        }
                                                    >
                                                        {sector.avgChangePct >= 0 ? "+" : ""}
                                                        {sector.avgChangePct.toFixed(2)}%
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[10px] uppercase text-[#8b8b8b]">
                                                        Avg RVOL
                                                    </div>
                                                    <div className="text-[#2597d0]">
                                                        {sector.avgRvol.toFixed(2)}x
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[10px] uppercase text-[#8b8b8b]">
                                                        Net Flow
                                                    </div>
                                                    <div
                                                        className={
                                                            sector.netFlowCr >= 0
                                                                ? "text-emerald-700 dark:text-emerald-400"
                                                                : "text-rose-600 dark:text-rose-400"
                                                        }
                                                    >
                                                        {sector.netFlowCr >= 0 ? "+" : "-"}₹
                                                        {inrFmt.format(Math.abs(sector.netFlowCr))} Cr
                                                    </div>
                                                </div>
                                                <span className="text-[#8b8b8b]">
                                                    {isExpanded ? "▲" : "▼"}
                                                </span>
                                            </div>
                                        </button>

                                        {isExpanded && (
                                            <div className="border-t border-[#e5e5ed] bg-[#f5f5f5]/75 p-5 dark:border-[#1f2839] dark:bg-[#0a0e15]">
                                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#070709] dark:text-slate-200">
                                                        {sector.sectorName} Stocks Ranked by R-Factor
                                                    </span>
                                                    <Link
                                                        href={`/heatmap?sector=${encodeURIComponent(
                                                            sector.sectorId
                                                        )}`}
                                                        className="text-xs font-medium text-[#070709] hover:underline dark:text-slate-200"
                                                    >
                                                        View Sector Heatmap →
                                                    </Link>
                                                </div>

                                                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                                                    {sector.stocks.map((st) => (
                                                        <div
                                                            key={st.symbol}
                                                            className="flex items-center justify-between rounded-[12px] border border-[#e5e5ed] bg-white p-3.5 dark:border-[#1f2839] dark:bg-[#111622]"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-display text-xs font-semibold text-[#070709] dark:text-white">
                                                                        {st.symbol}
                                                                    </span>
                                                                    <span
                                                                        className={`rounded-full border px-2 py-px text-[10px] font-medium ${getOiBadgeClasses(
                                                                            st.oiBuildup
                                                                        )}`}
                                                                    >
                                                                        {st.oiBuildup}
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1 font-mono text-[11px] text-[#60606c] tabular-nums dark:text-slate-400">
                                                                    {formatInr(st.ltp)} ·{" "}
                                                                    <span
                                                                        className={
                                                                            st.changePercent >= 0
                                                                                ? "text-emerald-700 dark:text-emerald-400"
                                                                                : "text-rose-600 dark:text-rose-400"
                                                                        }
                                                                    >
                                                                        {st.changePercent >= 0 ? "+" : ""}
                                                                        {st.changePercent.toFixed(2)}%
                                                                    </span>{" "}
                                                                    · {st.rvol.toFixed(2)}x
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                <div className="text-right">
                                                                    <div className="text-[9.5px] font-medium uppercase text-[#8b8b8b]">
                                                                        R.Factor
                                                                    </div>
                                                                    <div className="font-mono text-sm font-semibold text-[#2597d0] tabular-nums">
                                                                        {st.rFactor.toFixed(2)}
                                                                    </div>
                                                                </div>
                                                                <a
                                                                    href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
                                                                        `NSE:${st.symbol}`
                                                                    )}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    title={`View ${st.symbol} chart`}
                                                                    className="rounded-full border border-[#bebecc] bg-white px-2.5 py-1 font-mono text-[10px] font-medium text-[#070709] hover:border-[#070709] dark:border-[#263044] dark:bg-[#141b29] dark:text-slate-200"
                                                                >
                                                                    ↗
                                                                </a>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
