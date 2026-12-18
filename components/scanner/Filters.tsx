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
            className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]"
        >
            {/* Row 1: Search + Direction + Score Slider + Quick Toggles */}
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                {/* Search + Direction Segmented Control */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
                        <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        >
                            <circle
                                cx="9"
                                cy="9"
                                r="5.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                            />
                            <path
                                d="M13.5 13.5L17 17"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                            />
                        </svg>
                        <input
                            type="text"
                            value={filters.searchQuery}
                            onChange={(e) => update("searchQuery", e.target.value)}
                            placeholder="Filter ticker or company..."
                            aria-label="Search stock symbol or name"
                            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-400"
                        />
                    </div>

                    {/* Direction Toggle: Both / Long / Short */}
                    <div
                        role="group"
                        aria-label="Direction filter"
                        className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]"
                    >
                        {(["Both", "Long", "Short"] as Array<"Both" | TradeDirection>).map(
                            (dir) => {
                                const active = filters.direction === dir;
                                const activeStyle =
                                    dir === "Long"
                                        ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950"
                                        : dir === "Short"
                                          ? "bg-rose-600 text-white dark:bg-rose-500 dark:text-white"
                                          : "bg-slate-950 text-white dark:bg-[#242e42] dark:text-white";
                                return (
                                    <button
                                        key={dir}
                                        type="button"
                                        onClick={() => update("direction", dir)}
                                        className={`h-full rounded-lg px-3 text-xs font-extrabold transition-all ${
                                            active
                                                ? `${activeStyle} shadow-xs`
                                                : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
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
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 dark:border-[#20293a] dark:bg-[#121722]">
                    <div className="flex items-center gap-2">
                        <label
                            htmlFor="min-score-slider"
                            className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                        >
                            Min Score
                        </label>
                        <span className="min-w-[34px] rounded-md bg-slate-950 px-1.5 py-0.5 text-center font-mono text-xs font-extrabold text-white tabular-nums dark:bg-emerald-500/20 dark:text-emerald-300">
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
                        className="h-1.5 w-28 cursor-pointer accent-emerald-500 sm:w-36"
                    />
                    <div className="flex items-center gap-1">
                        {SCORE_PRESETS.map((preset) => {
                            const active = filters.minScore === preset.value;
                            return (
                                <button
                                    key={preset.value}
                                    type="button"
                                    onClick={() => update("minScore", preset.value)}
                                    className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                                        active
                                            ? "bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                            : "text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-[#1e2636]"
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
            <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-slate-200/70 pt-3 dark:border-[#1c2434]">
                {/* Sector Filter */}
                <div className="flex items-center gap-1.5">
                    <label
                        htmlFor="sector-select"
                        className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                        Sector
                    </label>
                    <select
                        id="sector-select"
                        value={filters.sector}
                        onChange={(e) => update("sector", e.target.value)}
                        className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        <option value="ALL">All Sectors</option>
                        {sectors.map((sec) => (
                            <option key={sec} value={sec}>
                                {sec}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Volume Expansion Minimum */}
                <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Vol Exp
                    </span>
                    <div className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-[#253044] dark:bg-[#131823]">
                        {VOL_PRESETS.map((vp) => {
                            const active = filters.minVolumeExpansion === vp.value;
                            return (
                                <button
                                    key={vp.value}
                                    type="button"
                                    onClick={() => update("minVolumeExpansion", vp.value)}
                                    className={`h-full rounded-md px-2 text-[11px] font-bold transition-colors ${
                                        active
                                            ? "bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                            : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                                    }`}
                                >
                                    {vp.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* OI Buildup Type */}
                <div className="flex items-center gap-1.5">
                    <label
                        htmlFor="oi-select"
                        className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                        OI
                    </label>
                    <select
                        id="oi-select"
                        value={filters.oiBuildup}
                        onChange={(e) =>
                            update("oiBuildup", e.target.value as "ALL" | OiBuildupType)
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        {OI_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                                {opt === "ALL" ? "All OI Types" : opt}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Market Cap Tier */}
                <div className="flex items-center gap-1.5">
                    <label
                        htmlFor="cap-select"
                        className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                        Cap
                    </label>
                    <select
                        id="cap-select"
                        value={filters.marketCap}
                        onChange={(e) =>
                            update("marketCap", e.target.value as "ALL" | MarketCapTier)
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-[#253044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        {CAP_OPTIONS.map((cap) => (
                            <option key={cap} value={cap}>
                                {cap === "ALL" ? "All Caps" : cap}
                            </option>
                        ))}
                    </select>
                </div>

                {/* F&O Only Toggle */}
                <button
                    type="button"
                    role="switch"
                    aria-checked={filters.fnoOnly}
                    onClick={() => update("fnoOnly", !filters.fnoOnly)}
                    className={`inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-xs font-extrabold transition-all ${
                        filters.fnoOnly
                            ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                    <span
                        className={`h-2 w-2 rounded-full ${
                            filters.fnoOnly
                                ? "bg-emerald-500"
                                : "bg-slate-400 dark:bg-slate-600"
                        }`}
                    />
                    <span>F&amp;O Only</span>
                </button>

                {/* Watchlist Only Toggle */}
                <button
                    type="button"
                    onClick={() => update("watchlistOnly", !filters.watchlistOnly)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-extrabold transition-all ${
                        filters.watchlistOnly
                            ? "border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                    <span>★</span>
                    <span>Watchlist</span>
                    {watchlistCount > 0 && (
                        <span className="rounded bg-black/10 px-1 font-mono text-[10px] dark:bg-white/10">
                            {watchlistCount}
                        </span>
                    )}
                </button>

                {/* Reset Button */}
                {!isDefault && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-[#253044] dark:text-slate-400 dark:hover:border-slate-500 dark:hover:text-white"
                    >
                        Reset Filters
                    </button>
                )}
            </div>
        </section>
    );
}
