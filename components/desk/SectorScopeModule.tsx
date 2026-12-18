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
                eyebrow="05 · TradeFinder Sector R-Factor Matrix"
                title="Sector Scope"
                subtitle="Visualizes live sector leadership by average R-Factor and expands directly into each sector's strongest big-player stocks."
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

                    {/* Visual Sector R-Factor Bar Chart (TradeFinder-style top chart) */}
                    {filteredSectors.length > 0 && (
                        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                        Sector Momentum Histogram
                                    </div>
                                    <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                        Top Sectors by Avg R-Factor
                                    </h2>
                                </div>

                                <div className="inline-flex h-8 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                                    {(["All", "Bullish", "Bearish"] as const).map((b) => (
                                        <button
                                            key={b}
                                            type="button"
                                            onClick={() => setBiasFilter(b)}
                                            className={`h-full rounded-lg px-2.5 text-xs font-extrabold ${
                                                biasFilter === b
                                                    ? "bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                    : "text-slate-600 dark:text-slate-400"
                                            }`}
                                        >
                                            {b}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {filteredSectors.slice(0, 12).map((sec) => {
                                    const isBull = sec.bias === "Bullish";
                                    const barPct = Math.round((sec.avgRFactor / maxRFactor) * 100);
                                    const selected = activeExpandedId === sec.sectorId;
                                    return (
                                        <button
                                            key={sec.sectorId}
                                            type="button"
                                            onClick={() => setExpandedSectorId(sec.sectorId)}
                                            className={`rounded-xl border p-2.5 text-left transition-all ${
                                                selected
                                                    ? "border-emerald-500/60 bg-emerald-50/40 dark:bg-[#131d2b]"
                                                    : "border-slate-200/80 bg-slate-50/60 hover:border-slate-300 dark:border-[#1e2738] dark:bg-[#111622]"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between text-xs font-extrabold">
                                                <span className="truncate text-slate-950 dark:text-white">
                                                    {sec.sectorName}
                                                </span>
                                                <span className="font-mono text-cyan-700 dark:text-cyan-300">
                                                    RF {sec.avgRFactor.toFixed(2)}
                                                </span>
                                            </div>
                                            <div className="mt-1.5 flex items-center gap-2">
                                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-[#1c2536]">
                                                    <div
                                                        style={{ width: `${barPct}%` }}
                                                        className={`h-full rounded-full ${
                                                            isBull ? "bg-emerald-500" : "bg-rose-500"
                                                        }`}
                                                    />
                                                </div>
                                                <span
                                                    className={`w-14 text-right font-mono text-[11px] font-extrabold tabular-nums ${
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
                                        className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-all dark:bg-[#0d1118] ${
                                            isExpanded
                                                ? "border-emerald-500/50"
                                                : "border-slate-200/90 dark:border-[#222b3c]"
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
                                            className="flex w-full flex-col gap-3 p-4 text-left hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:hover:bg-[#111723]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-extrabold text-slate-700 dark:bg-[#192132] dark:text-slate-200">
                                                    #{idx + 1}
                                                </span>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                                            {sector.sectorName}
                                                        </h2>
                                                        <span
                                                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                                                                isBull
                                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                            }`}
                                                        >
                                                            {sector.advancers}A /{" "}
                                                            {sector.decliners}D
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                                        Avg R-Factor:{" "}
                                                        <span className="text-cyan-700 dark:text-cyan-300">
                                                            {sector.avgRFactor.toFixed(2)}
                                                        </span>{" "}
                                                        · {sector.stocks.length} stocks
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-5 font-mono text-xs font-extrabold tabular-nums">
                                                <div>
                                                    <div className="text-[9.5px] uppercase text-slate-400">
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
                                                    <div className="text-[9.5px] uppercase text-slate-400">
                                                        Avg RVOL
                                                    </div>
                                                    <div className="text-amber-600 dark:text-amber-300">
                                                        {sector.avgRvol.toFixed(2)}x
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[9.5px] uppercase text-slate-400">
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
                                                        {inrFmt.format(
                                                            Math.abs(sector.netFlowCr)
                                                        )}{" "}
                                                        Cr
                                                    </div>
                                                </div>
                                                <span className="text-slate-400">
                                                    {isExpanded ? "▲" : "▼"}
                                                </span>
                                            </div>
                                        </button>

                                        {isExpanded && (
                                            <div className="border-t border-slate-200/80 bg-slate-50/70 p-4 dark:border-[#1f2839] dark:bg-[#0a0e15]">
                                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                                        {sector.sectorName} Stocks Ranked by R-Factor
                                                    </span>
                                                    <Link
                                                        href={`/heatmap?sector=${encodeURIComponent(
                                                            sector.sectorId
                                                        )}`}
                                                        className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                                                    >
                                                        View Sector Heatmap →
                                                    </Link>
                                                </div>

                                                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                                                    {sector.stocks.map((st) => (
                                                        <div
                                                            key={st.symbol}
                                                            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3 dark:border-[#1f2839] dark:bg-[#111622]"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-display text-xs font-extrabold text-slate-950 dark:text-white">
                                                                        {st.symbol}
                                                                    </span>
                                                                    <span
                                                                        className={`rounded border px-1.5 py-px text-[10px] font-bold ${getOiBadgeClasses(
                                                                            st.oiBuildup
                                                                        )}`}
                                                                    >
                                                                        {st.oiBuildup}
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1 font-mono text-[11px] font-bold text-slate-500 tabular-nums dark:text-slate-400">
                                                                    {formatInr(st.ltp)} ·{" "}
                                                                    <span
                                                                        className={
                                                                            st.changePercent >= 0
                                                                                ? "text-emerald-700 dark:text-emerald-400"
                                                                                : "text-rose-600 dark:text-rose-400"
                                                                        }
                                                                    >
                                                                        {st.changePercent >= 0
                                                                            ? "+"
                                                                            : ""}
                                                                        {st.changePercent.toFixed(
                                                                            2
                                                                        )}
                                                                        %
                                                                    </span>{" "}
                                                                    · {st.rvol.toFixed(2)}x
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                <div className="text-right">
                                                                    <div className="text-[9.5px] font-extrabold uppercase text-slate-400">
                                                                        R.Factor
                                                                    </div>
                                                                    <div className="font-mono text-sm font-extrabold text-cyan-700 tabular-nums dark:text-cyan-300">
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
                                                                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10px] font-extrabold text-slate-700 hover:border-emerald-500 dark:border-[#263044] dark:bg-[#141b29] dark:text-slate-200"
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
