"use client";

import React from "react";
import type {
    MarketCapTier,
    OiBuildupType,
    ScannerFilters,
    TradeDirection,
} from "@/lib/scannerScoring";

export interface FiltersProps {
    filters: ScannerFilters;
    sectors: string[];
    watchlistCount: number;
    onChange: (next: ScannerFilters) => void;
    onReset: () => void;
}

const OI_OPTIONS: Array<"ALL" | OiBuildupType> = [
    "ALL",
    "Long Buildup",
    "Short Buildup",
    "Short Covering",
    "Long Unwinding",
];

const VOL_PRESETS = [
    { label: "Any Vol", value: 0 },
    { label: "> 1.2x", value: 1.2 },
    { label: "> 1.5x", value: 1.5 },
    { label: "> 2.0x", value: 2.0 },
];

const SCORE_PRESETS = [
    { label: "All (0+)", value: 0 },
    { label: "65+ Setup", value: 65 },
    { label: "80+ High", value: 80 },
];

const CAP_OPTIONS: Array<"ALL" | MarketCapTier> = [
    "ALL",
    "Large Cap",
    "Mid Cap",
    "Small Cap",
];

export default function Filters({
    filters,
    sectors,
    watchlistCount,
    onChange,
    onReset,
}: FiltersProps) {
    const update = <K extends keyof ScannerFilters>(
        key: K,
        value: ScannerFilters[K]
    ) => {
        onChange({ ...filters, [key]: value });
    };

    const isDefault =
        filters.direction === "Both" &&
        filters.minScore === 65 &&
        filters.sector === "ALL" &&
        filters.minVolumeExpansion === 0 &&
        filters.oiBuildup === "ALL" &&
        filters.marketCap === "ALL" &&
        !filters.fnoOnly &&
        !filters.watchlistOnly &&
        filters.searchQuery.trim() === "";

    return (
        <section
            aria-label="Scanner filters"
            className="letters-card p-5 sm:p-6"
        >
            {/* Row 1: Search + Direction + Score Slider + Quick Toggles */}
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
                        <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2597d0]"
                        >
                            <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.75" />
                            <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                        </svg>
                        <input
                            type="text"
                            value={filters.searchQuery}
                            onChange={(e) => update("searchQuery", e.target.value)}
                            placeholder="Filter ticker or company..."
                            aria-label="Search stock symbol or name"
                            className="h-9 w-full rounded-[12px] border border-[#e5e5ed] bg-[#f5f5f5] pl-9 pr-3 text-xs font-medium text-[#070709] placeholder:text-[#8b8b8b] focus:border-[#070709] focus:bg-white focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-white dark:placeholder:text-slate-500"
                        />
                    </div>

                    {/* Direction Toggle: Both / Long / Short */}
                    <div
                        role="group"
                        aria-label="Direction filter"
                        className="inline-flex h-9 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]"
                    >
                        {(["Both", "Long", "Short"] as Array<"Both" | TradeDirection>).map(
                            (dir) => {
                                const active = filters.direction === dir;
                                const activeStyle =
                                    dir === "Long"
                                        ? "bg-emerald-600 text-white"
                                        : dir === "Short"
                                          ? "bg-rose-600 text-white"
                                          : "bg-[#070709] text-white dark:bg-white dark:text-[#070709]";
                                return (
                                    <button
                                        key={dir}
                                        type="button"
                                        onClick={() => update("direction", dir)}
                                        className={`h-full rounded-full px-3 text-xs font-medium transition-all ${
                                            active
                                                ? `${activeStyle} shadow-2xs`
                                                : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
                                        }`}
                                    >
                                        {dir === "Long"
                                            ? "▲ Long"
                                            : dir === "Short"
                                              ? "▼ Short"
                                              : "Both"}
                                    </button>
                                );
                            }
                        )}
                    </div>
                </div>

                {/* Minimum Score Slider + Presets */}
                <div className="flex flex-wrap items-center gap-3 rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-4 py-1.5 dark:border-[#20293a] dark:bg-[#121722]">
                    <div className="flex items-center gap-2">
                        <label
                            htmlFor="min-score-slider"
                            className="text-[11px] font-medium uppercase tracking-wider text-[#60606c] dark:text-slate-400"
                        >
                            Min Score
                        </label>
                        <span className="min-w-[34px] rounded-full bg-[#070709] px-2 py-0.5 text-center font-mono text-xs font-semibold text-white tabular-nums dark:bg-white dark:text-[#070709]">
                            {filters.minScore}
                        </span>
                    </div>
                    <input
                        id="min-score-slider"
                        type="range"
                        min={0}
                        max={95}
                        step={5}
                        value={filters.minScore}
                        onChange={(e) => update("minScore", Number(e.target.value))}
                        className="h-1.5 w-28 cursor-pointer accent-[#2597d0] sm:w-36"
                    />
                    <div className="flex items-center gap-1">
                        {SCORE_PRESETS.map((preset) => {
                            const active = filters.minScore === preset.value;
                            return (
                                <button
                                    key={preset.value}
                                    type="button"
                                    onClick={() => update("minScore", preset.value)}
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                        active
                                            ? "bg-[#070709] text-white dark:bg-white dark:text-[#070709]"
                                            : "text-[#60606c] hover:bg-white dark:text-slate-400 dark:hover:bg-[#1e2636]"
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Row 2: Sector, Volume Expansion, OI Buildup, Market Cap, F&O Only, Watchlist */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#e5e5ed] pt-3.5 dark:border-[#1c2434]">
                <div className="flex items-center gap-1.5">
                    <label
                        htmlFor="sector-select"
                        className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]"
                    >
                        Sector
                    </label>
                    <select
                        id="sector-select"
                        value={filters.sector}
                        onChange={(e) => update("sector", e.target.value)}
                        className="h-8 rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 text-xs font-medium text-[#070709] focus:border-[#070709] focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        <option value="ALL">All Sectors</option>
                        {sectors.map((sec) => (
                            <option key={sec} value={sec}>
                                {sec}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                        Vol Exp
                    </span>
                    <div className="inline-flex h-8 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-0.5 dark:border-[#253044] dark:bg-[#131823]">
                        {VOL_PRESETS.map((vp) => {
                            const active = filters.minVolumeExpansion === vp.value;
                            return (
                                <button
                                    key={vp.value}
                                    type="button"
                                    onClick={() => update("minVolumeExpansion", vp.value)}
                                    className={`h-full rounded-full px-2.5 text-[11px] font-medium transition-colors ${
                                        active
                                            ? "bg-[#070709] text-white dark:bg-white dark:text-[#070709]"
                                            : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
                                    }`}
                                >
                                    {vp.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex items-center gap-1.5">
                    <label
                        htmlFor="oi-select"
                        className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]"
                    >
                        OI
                    </label>
                    <select
                        id="oi-select"
                        value={filters.oiBuildup}
                        onChange={(e) =>
                            update("oiBuildup", e.target.value as "ALL" | OiBuildupType)
                        }
                        className="h-8 rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 text-xs font-medium text-[#070709] focus:border-[#070709] focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        {OI_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                                {opt === "ALL" ? "All OI Types" : opt}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-1.5">
                    <label
                        htmlFor="cap-select"
                        className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]"
                    >
                        Cap
                    </label>
                    <select
                        id="cap-select"
                        value={filters.marketCap}
                        onChange={(e) =>
                            update("marketCap", e.target.value as "ALL" | MarketCapTier)
                        }
                        className="h-8 rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 text-xs font-medium text-[#070709] focus:border-[#070709] focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        {CAP_OPTIONS.map((cap) => (
                            <option key={cap} value={cap}>
                                {cap === "ALL" ? "All Caps" : cap}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={filters.fnoOnly}
                    onClick={() => update("fnoOnly", !filters.fnoOnly)}
                    className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-all ${
                        filters.fnoOnly
                            ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                            : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                    <span
                        className={`h-1.5 w-1.5 rounded-full ${
                            filters.fnoOnly ? "bg-[#2597d0]" : "bg-[#8b8b8b]"
                        }`}
                    />
                    <span>F&amp;O Only</span>
                </button>

                <button
                    type="button"
                    onClick={() => update("watchlistOnly", !filters.watchlistOnly)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all ${
                        filters.watchlistOnly
                            ? "border-[#070709] bg-[#d7e6f5] text-[#070709] dark:border-[#2597d0]/40 dark:bg-[#2597d0]/20 dark:text-sky-300"
                            : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                    <span className="text-[#2597d0]">★</span>
                    <span>Watchlist</span>
                    {watchlistCount > 0 && (
                        <span className="rounded-full bg-black/10 px-1.5 font-mono text-[10px] dark:bg-white/10">
                            {watchlistCount}
                        </span>
                    )}
                </button>

                {!isDefault && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="ml-auto inline-flex h-8 items-center gap-1 rounded-full border border-[#bebecc] bg-white px-3 text-xs font-medium text-[#60606c] transition-colors hover:border-[#070709] hover:text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                    >
                        Reset Filters
                    </button>
                )}
            </div>
        </section>
    );
}
