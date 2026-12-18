"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { LiveIntradayBar } from "@/app/api/yahoo-intraday/route";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import { getOiBadgeClasses } from "@/components/scanner/scannerStyles";
import {
    buildLiveOptionApexFromBars,
    type OptionApexCandle,
} from "@/lib/tradingDeskLive";
import type { OiBuildupType } from "@/lib/scannerScoring";

const BUILDUP_FILTERS: Array<"ALL" | OiBuildupType> = [
    "ALL",
    "Long Buildup",
    "Short Buildup",
    "Short Covering",
    "Long Unwinding",
];

interface IntradayApiResponse {
    ok: boolean;
    spotPrice: number;
    changePercent: number;
    fetchedAt: string;
    bars: LiveIntradayBar[];
}

export default function OptionApexModule() {
    const [symbol, setSymbol] = useState<"NIFTY" | "BANKNIFTY">("NIFTY");
    const [timeframe, setTimeframe] = useState<"15m" | "5m">("15m");
    const [buildupFilter, setBuildupFilter] = useState<"ALL" | OiBuildupType>("ALL");
    const [bars, setBars] = useState<LiveIntradayBar[]>([]);
    const [fetchedAt, setFetchedAt] = useState("");
    const [loading, setLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [reloadNonce, setReloadNonce] = useState(0);

    useEffect(() => {
        let cancelled = false;
        async function fetchBars() {
            try {
                const res = await fetch(
                    `/api/yahoo-intraday?index=${encodeURIComponent(symbol)}&interval=${timeframe}`,
                    { cache: "no-store" }
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const json = (await res.json()) as IntradayApiResponse;
                if (!json.ok || json.bars.length === 0) {
                    throw new Error("No bars returned");
                }
                if (cancelled) return;
                setBars(json.bars);
                setFetchedAt(json.fetchedAt);
                setHasError(false);
            } catch {
                if (!cancelled) {
                    setBars([]);
                    setHasError(true);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        void fetchBars();
        return () => {
            cancelled = true;
        };
    }, [symbol, timeframe, reloadNonce]);

    const triggerReload = useCallback(() => {
        setLoading(true);
        setHasError(false);
        setReloadNonce((n) => n + 1);
    }, []);

    const allCandles = useMemo(() => buildLiveOptionApexFromBars(bars), [bars]);

    const filteredCandles = useMemo(() => {
        if (buildupFilter === "ALL") return allCandles;
        return allCandles.filter((c) => c.buildupType === buildupFilter);
    }, [allCandles, buildupFilter]);

    const [selectedCandleId, setSelectedCandleId] = useState<string | null>(null);

    const activeCandle: OptionApexCandle | null =
        filteredCandles.find((c) => c.id === selectedCandleId) ??
        filteredCandles[filteredCandles.length - 1] ??
        null;

    const priceBounds = useMemo(() => {
        if (allCandles.length === 0) return { min: 0, max: 100 };
        const highs = allCandles.map((c) => c.high);
        const lows = allCandles.map((c) => c.low);
        const min = Math.min(...lows);
        const max = Math.max(...highs);
        const pad = Math.max(5, (max - min) * 0.12);
        return { min: min - pad, max: max + pad };
    }, [allCandles]);

    const summaryStats = useMemo(() => {
        const counts = {
            longBuildup: allCandles.filter((c) => c.buildupType === "Long Buildup").length,
            shortBuildup: allCandles.filter((c) => c.buildupType === "Short Buildup").length,
            shortCovering: allCandles.filter((c) => c.buildupType === "Short Covering").length,
            longUnwinding: allCandles.filter((c) => c.buildupType === "Long Unwinding").length,
        };
        const avgSentiment =
            allCandles.length > 0
                ? Math.round(
                      allCandles.reduce((s, c) => s + c.sentimentScore, 0) /
                          allCandles.length
                  )
                : 0;
        return { counts, avgSentiment };
    }, [allCandles]);

    const chartW = 760;
    const priceH = 195;
    const sentH = 72;
    const totalH = priceH + sentH + 28;
    const stepX = chartW / Math.max(1, allCandles.length);

    const priceToY = (p: number) => {
        const ratio =
            (p - priceBounds.min) /
            Math.max(1, priceBounds.max - priceBounds.min);
        return priceH - 12 - ratio * (priceH - 28);
    };

    const updatedIst = fetchedAt
        ? `${new Intl.DateTimeFormat("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
          }).format(new Date(fetchedAt))} IST`
        : "Syncing...";

    return (
        <div className="space-y-5">
            {/* Header + Controls */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between dark:border-[#222b3c] dark:bg-[#0d1118]">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                            02 · Live Intraday Candle Positioning Strip
                        </span>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            YAHOO LIVE BARS
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                            {updatedIst}
                        </span>
                    </div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                        Option Apex
                    </h1>
                    <p className="text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                        Live candle-by-candle positioning tracking Long Buildup, Short Buildup, Short Covering, and Long Unwinding throughout the session.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                        {(["NIFTY", "BANKNIFTY"] as const).map((sym) => (
                            <button
                                key={sym}
                                type="button"
                                onClick={() => {
                                    setSelectedCandleId(null);
                                    setLoading(true);
                                    setHasError(false);
                                    setSymbol(sym);
                                }}
                                className={`h-full rounded-lg px-3 font-mono text-xs font-extrabold transition-all ${
                                    symbol === sym
                                        ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                        : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                                }`}
                            >
                                {sym}
                            </button>
                        ))}
                    </div>

                    <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                        {(["15m", "5m"] as const).map((tf) => (
                            <button
                                key={tf}
                                type="button"
                                onClick={() => {
                                    setSelectedCandleId(null);
                                    setLoading(true);
                                    setHasError(false);
                                    setTimeframe(tf);
                                }}
                                className={`h-full rounded-lg px-3 font-mono text-xs font-extrabold transition-all ${
                                    timeframe === tf
                                        ? "bg-white text-slate-950 shadow-xs dark:bg-[#232c3f] dark:text-white"
                                        : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                                }`}
                            >
                                {tf}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={triggerReload}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        ↻
                    </button>
                </div>
            </section>

            {loading ? (
                <DeskSkeleton rows={4} />
            ) : hasError || allCandles.length === 0 ? (
                <DeskEmptyState
                    title={`Unable to load live ${timeframe} candles for ${symbol}`}
                    description="Yahoo Finance intraday feed did not return candles right now. Retry to refresh live bars."
                    onReset={triggerReload}
                />
            ) : (
                <>
                    {/* Summary KPI Strip */}
                    <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                Day Sentiment
                            </div>
                            <div
                                className={`mt-1 font-mono text-xl font-extrabold tabular-nums ${
                                    summaryStats.avgSentiment >= 0
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {summaryStats.avgSentiment >= 0 ? "+" : ""}
                                {summaryStats.avgSentiment} / 100
                            </div>
                        </div>
                        <div className="rounded-2xl border border-emerald-200/80 bg-white p-3.5 shadow-sm dark:border-emerald-500/25 dark:bg-[#0d1118]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Long Buildup
                            </div>
                            <div className="mt-1 font-mono text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                {summaryStats.counts.longBuildup} bars
                            </div>
                        </div>
                        <div className="rounded-2xl border border-teal-200/80 bg-white p-3.5 shadow-sm dark:border-teal-500/25 dark:bg-[#0d1118]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                                Short Covering
                            </div>
                            <div className="mt-1 font-mono text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                {summaryStats.counts.shortCovering} bars
                            </div>
                        </div>
                        <div className="rounded-2xl border border-rose-200/80 bg-white p-3.5 shadow-sm dark:border-rose-500/25 dark:bg-[#0d1118]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                Short Buildup
                            </div>
                            <div className="mt-1 font-mono text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                {summaryStats.counts.shortBuildup} bars
                            </div>
                        </div>
                        <div className="col-span-2 rounded-2xl border border-amber-200/80 bg-white p-3.5 shadow-sm lg:col-span-1 dark:border-amber-500/25 dark:bg-[#0d1118]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                Long Unwinding
                            </div>
                            <div className="mt-1 font-mono text-xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                {summaryStats.counts.longUnwinding} bars
                            </div>
                        </div>
                    </section>

                    {/* Live Candlestick Chart + Selected Candle Inspector */}
                    <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 xl:col-span-8 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    {symbol} {timeframe} Live Intraday Candles ({allCandles.length})
                                </span>
                                <span className="text-[11px] font-semibold text-slate-400">
                                    Click any bar to inspect
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <svg
                                    viewBox={`0 0 ${chartW} ${totalH}`}
                                    className="h-auto min-w-[640px] w-full select-none"
                                    role="img"
                                    aria-label={`${symbol} ${timeframe} live candlestick chart`}
                                >
                                    {[0.2, 0.5, 0.8].map((t, i) => {
                                        const y = 14 + t * (priceH - 28);
                                        return (
                                            <line
                                                key={i}
                                                x1="0"
                                                x2={chartW}
                                                y1={y}
                                                y2={y}
                                                stroke="currentColor"
                                                className="text-slate-200/70 dark:text-[#1b2333]"
                                                strokeDasharray="3 3"
                                            />
                                        );
                                    })}

                                    {/* Separator between Candles & Sentiment Histogram */}
                                    <line
                                        x1="0"
                                        x2={chartW}
                                        y1={priceH + 6}
                                        y2={priceH + 6}
                                        stroke="currentColor"
                                        className="text-slate-200 dark:text-[#212b3f]"
                                    />
                                    <line
                                        x1="0"
                                        x2={chartW}
                                        y1={priceH + 6 + sentH / 2}
                                        y2={priceH + 6 + sentH / 2}
                                        stroke="currentColor"
                                        className="text-slate-200/70 dark:text-[#1b2333]"
                                        strokeDasharray="2 2"
                                    />

                                    {allCandles.map((candle, idx) => {
                                        const cx = idx * stepX + stepX / 2;
                                        const isUp = candle.close >= candle.open;
                                        const isSelected = activeCandle?.id === candle.id;
                                        const isHighlighted =
                                            buildupFilter === "ALL" ||
                                            candle.buildupType === buildupFilter;

                                        const yHigh = priceToY(candle.high);
                                        const yLow = priceToY(candle.low);
                                        const yOpen = priceToY(candle.open);
                                        const yClose = priceToY(candle.close);
                                        const bodyTop = Math.min(yOpen, yClose);
                                        const bodyH = Math.max(3, Math.abs(yOpen - yClose));
                                        const bodyW = Math.min(18, Math.max(4, stepX * 0.5));
                                        const sentMidY = priceH + 6 + sentH / 2;
                                        const sentBarH = Math.max(
                                            3,
                                            (Math.abs(candle.sentimentScore) / 100) *
                                                (sentH / 2 - 4)
                                        );
                                        const showTimeLabel =
                                            allCandles.length <= 16 ||
                                            idx % Math.ceil(allCandles.length / 10) === 0;

                                        return (
                                            <g
                                                key={candle.id}
                                                onClick={() => setSelectedCandleId(candle.id)}
                                                className="cursor-pointer"
                                                opacity={isHighlighted ? 1 : 0.28}
                                            >
                                                {isSelected && (
                                                    <rect
                                                        x={cx - stepX * 0.45}
                                                        y={4}
                                                        width={stepX * 0.9}
                                                        height={totalH - 22}
                                                        rx="5"
                                                        className="fill-slate-100 dark:fill-[#151e2e]"
                                                    />
                                                )}
                                                <line
                                                    x1={cx}
                                                    x2={cx}
                                                    y1={yHigh}
                                                    y2={yLow}
                                                    stroke={isUp ? "#10b981" : "#f43f5e"}
                                                    strokeWidth="1.8"
                                                />
                                                <rect
                                                    x={cx - bodyW / 2}
                                                    y={bodyTop}
                                                    width={bodyW}
                                                    height={bodyH}
                                                    rx="2"
                                                    fill={isUp ? "#10b981" : "#f43f5e"}
                                                />
                                                {/* Sentiment Momentum Bar */}
                                                <rect
                                                    x={cx - bodyW / 2}
                                                    y={
                                                        candle.sentimentScore >= 0
                                                            ? sentMidY - sentBarH
                                                            : sentMidY
                                                    }
                                                    width={bodyW}
                                                    height={sentBarH}
                                                    rx="1.5"
                                                    fill={
                                                        candle.sentimentScore >= 0
                                                            ? "#10b981"
                                                            : "#f43f5e"
                                                    }
                                                    fillOpacity="0.85"
                                                />
                                                {showTimeLabel && (
                                                    <text
                                                        x={cx}
                                                        y={totalH - 5}
                                                        textAnchor="middle"
                                                        className={`fill-current font-mono text-[9px] font-bold ${
                                                            isSelected
                                                                ? "text-emerald-600 dark:text-emerald-400"
                                                                : "text-slate-400"
                                                        }`}
                                                    >
                                                        {candle.time}
                                                    </text>
                                                )}
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm xl:col-span-4 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            {activeCandle ? (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                                Selected Candle · {activeCandle.time} IST
                                            </div>
                                            <div className="font-display mt-0.5 text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                                {activeCandle.close.toLocaleString("en-IN")}
                                            </div>
                                        </div>
                                        <span
                                            className={`rounded-lg border px-2.5 py-1 text-xs font-extrabold ${getOiBadgeClasses(
                                                activeCandle.buildupType
                                            )}`}
                                        >
                                            {activeCandle.buildupType}
                                        </span>
                                    </div>

                                    <p className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs font-medium leading-relaxed text-slate-700 dark:border-[#1f283a] dark:bg-[#121723] dark:text-slate-300">
                                        {activeCandle.note}
                                    </p>

                                    <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#1f283a] dark:bg-[#111622]">
                                            <div className="text-[10px] font-bold text-slate-400">
                                                Open
                                            </div>
                                            <div className="mt-0.5 font-extrabold text-slate-900 dark:text-white">
                                                {activeCandle.open.toLocaleString("en-IN")}
                                            </div>
                                        </div>
                                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#1f283a] dark:bg-[#111622]">
                                            <div className="text-[10px] font-bold text-slate-400">
                                                Bar Δ%
                                            </div>
                                            <div
                                                className={`mt-0.5 font-extrabold ${
                                                    activeCandle.priceDeltaPct >= 0
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : "text-rose-600 dark:text-rose-400"
                                                }`}
                                            >
                                                {activeCandle.priceDeltaPct >= 0 ? "+" : ""}
                                                {activeCandle.priceDeltaPct.toFixed(2)}%
                                            </div>
                                        </div>
                                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#1f283a] dark:bg-[#111622]">
                                            <div className="text-[10px] font-bold text-slate-400">
                                                Low – High
                                            </div>
                                            <div className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
                                                {activeCandle.low} – {activeCandle.high}
                                            </div>
                                        </div>
                                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#1f283a] dark:bg-[#111622]">
                                            <div className="text-[10px] font-bold text-slate-400">
                                                Sentiment
                                            </div>
                                            <div className="mt-0.5 font-extrabold text-slate-800 dark:text-slate-200">
                                                {activeCandle.sentimentScore >= 0 ? "+" : ""}
                                                {activeCandle.sentimentScore}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <DeskEmptyState
                                    title="No candle matches filter"
                                    onReset={() => setBuildupFilter("ALL")}
                                />
                            )}
                        </div>
                    </section>

                    {/* Candle-by-Candle Vertical Strip */}
                    <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                Candle-by-Candle Position Strip
                            </h2>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {BUILDUP_FILTERS.map((bf) => {
                                    const active = buildupFilter === bf;
                                    return (
                                        <button
                                            key={bf}
                                            type="button"
                                            onClick={() => setBuildupFilter(bf)}
                                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                                active
                                                    ? "border-emerald-500 bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                    : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
                                            }`}
                                        >
                                            {bf === "ALL" ? "All Candles" : bf}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {filteredCandles.length === 0 ? (
                            <DeskEmptyState
                                title="No candles match this buildup type"
                                onReset={() => setBuildupFilter("ALL")}
                            />
                        ) : (
                            <div className="space-y-2">
                                {filteredCandles.map((c) => {
                                    const selected = activeCandle?.id === c.id;
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setSelectedCandleId(c.id)}
                                            className={`flex w-full flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all sm:flex-row sm:items-center ${
                                                selected
                                                    ? "border-emerald-500/60 bg-emerald-50/40 dark:border-emerald-500/40 dark:bg-[#131e2c]"
                                                    : "border-slate-200/80 bg-slate-50/60 hover:border-slate-300 dark:border-[#1e2738] dark:bg-[#111622] dark:hover:border-[#2f3d57]"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="rounded-md bg-slate-950 px-2 py-1 font-mono text-xs font-extrabold text-white dark:bg-[#1c2536]">
                                                    {c.time}
                                                </span>
                                                <span
                                                    className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${getOiBadgeClasses(
                                                        c.buildupType
                                                    )}`}
                                                >
                                                    {c.buildupType}
                                                </span>
                                                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                    {c.note}
                                                </span>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-4 font-mono text-xs font-bold tabular-nums">
                                                <span
                                                    className={
                                                        c.priceDeltaPct >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }
                                                >
                                                    {c.close.toLocaleString("en-IN")} (
                                                    {c.priceDeltaPct >= 0 ? "+" : ""}
                                                    {c.priceDeltaPct.toFixed(2)}%)
                                                </span>
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    Sent {c.sentimentScore >= 0 ? "+" : ""}
                                                    {c.sentimentScore}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
