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
            <section className="letters-card flex flex-col gap-4 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                            <span>02 · Intraday Candle Positioning</span>
                        </span>
                        <span className="rounded-full border border-[#bebecc] bg-[#f5f5f5] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#070709] dark:border-[#283144] dark:bg-[#141a26] dark:text-slate-200">
                            Yahoo Live Bars
                        </span>
                        <span className="font-mono text-[11px] text-[#8b8b8b]">
                            {updatedIst}
                        </span>
                    </div>
                    <h1 className="font-display text-2xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[34px] dark:text-white">
                        Option Apex
                    </h1>
                    <p className="max-w-2xl text-[14px] leading-[1.49] text-[#60606c] sm:text-[15px] dark:text-slate-400">
                        Inspect candle-by-candle Long Buildup, Short Buildup, Short Covering, and
                        Long Unwinding across the intraday session.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex h-10 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]">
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
                                className={`h-full rounded-full px-3.5 font-mono text-xs font-semibold transition-all ${
                                    symbol === sym
                                        ? "bg-[#070709] text-white shadow-[var(--shadow-subtle-2)] dark:bg-white dark:text-[#070709]"
                                        : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
                                }`}
                            >
                                {sym}
                            </button>
                        ))}
                    </div>

                    <div className="inline-flex h-10 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]">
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
                                className={`h-full rounded-full px-3 font-mono text-xs font-semibold transition-all ${
                                    timeframe === tf
                                        ? "bg-white text-[#070709] shadow-2xs dark:bg-[#232c3f] dark:text-white"
                                        : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
                                }`}
                            >
                                {tf}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={triggerReload}
                        aria-label="Reload option apex"
                        className="letters-pill-ghost h-10 w-10 border-[#bebecc] text-sm text-[#2597d0] dark:border-[#263044]"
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
                        <div className="letters-card p-4">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                Day Sentiment
                            </div>
                            <div
                                className={`mt-1.5 font-mono text-xl font-semibold tabular-nums ${
                                    summaryStats.avgSentiment >= 0
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {summaryStats.avgSentiment >= 0 ? "+" : ""}
                                {summaryStats.avgSentiment} / 100
                            </div>
                        </div>
                        <div className="letters-card p-4">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Long Buildup
                            </div>
                            <div className="mt-1.5 font-mono text-xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                {summaryStats.counts.longBuildup} bars
                            </div>
                        </div>
                        <div className="letters-card p-4">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#2597d0]">
                                Short Covering
                            </div>
                            <div className="mt-1.5 font-mono text-xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                {summaryStats.counts.shortCovering} bars
                            </div>
                        </div>
                        <div className="letters-card p-4">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                Short Buildup
                            </div>
                            <div className="mt-1.5 font-mono text-xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                {summaryStats.counts.shortBuildup} bars
                            </div>
                        </div>
                        <div className="letters-card col-span-2 p-4 lg:col-span-1">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                Long Unwinding
                            </div>
                            <div className="mt-1.5 font-mono text-xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                {summaryStats.counts.longUnwinding} bars
                            </div>
                        </div>
                    </section>

                    {/* Live Candlestick Chart + Selected Candle Inspector */}
                    <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                        <div className="letters-card p-5 sm:p-6 xl:col-span-8">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold uppercase tracking-wider text-[#60606c] dark:text-slate-400">
                                    {symbol} {timeframe} Live Intraday Candles ({allCandles.length})
                                </span>
                                <span className="text-[11px] text-[#8b8b8b]">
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
                                                className="text-[#e5e5ed] dark:text-[#1b2333]"
                                                strokeDasharray="3 3"
                                            />
                                        );
                                    })}

                                    <line
                                        x1="0"
                                        x2={chartW}
                                        y1={priceH + 6}
                                        y2={priceH + 6}
                                        stroke="currentColor"
                                        className="text-[#e5e5ed] dark:text-[#212b3f]"
                                    />
                                    <line
                                        x1="0"
                                        x2={chartW}
                                        y1={priceH + 6 + sentH / 2}
                                        y2={priceH + 6 + sentH / 2}
                                        stroke="currentColor"
                                        className="text-[#e5e5ed] dark:text-[#1b2333]"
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
                                                        className="fill-[#d7e6f5]/50 dark:fill-[#151e2e]"
                                                    />
                                                )}
                                                <line
                                                    x1={cx}
                                                    x2={cx}
                                                    y1={yHigh}
                                                    y2={yLow}
                                                    stroke={isUp ? "#059669" : "#dc2626"}
                                                    strokeWidth="1.8"
                                                />
                                                <rect
                                                    x={cx - bodyW / 2}
                                                    y={bodyTop}
                                                    width={bodyW}
                                                    height={bodyH}
                                                    rx="2"
                                                    fill={isUp ? "#059669" : "#dc2626"}
                                                />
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
                                                            ? "#2597d0"
                                                            : "#dc2626"
                                                    }
                                                    fillOpacity="0.85"
                                                />
                                                {showTimeLabel && (
                                                    <text
                                                        x={cx}
                                                        y={totalH - 5}
                                                        textAnchor="middle"
                                                        className={`fill-current font-mono text-[9px] font-semibold ${
                                                            isSelected
                                                                ? "text-[#2597d0]"
                                                                : "text-[#8b8b8b]"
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

                        <div className="letters-card p-6 xl:col-span-4">
                            {activeCandle ? (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                                Selected Candle · {activeCandle.time} IST
                                            </div>
                                            <div className="font-display mt-0.5 text-2xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                                {activeCandle.close.toLocaleString("en-IN")}
                                            </div>
                                        </div>
                                        <span
                                            className={`rounded-full border px-3 py-1 text-xs font-medium ${getOiBadgeClasses(
                                                activeCandle.buildupType
                                            )}`}
                                        >
                                            {activeCandle.buildupType}
                                        </span>
                                    </div>

                                    <p className="rounded-[12px] bg-[#f5f5f5] p-3.5 text-xs leading-relaxed text-[#60606c] dark:bg-[#121723] dark:text-slate-300">
                                        {activeCandle.note}
                                    </p>

                                    <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                                        <div className="rounded-[12px] bg-[#f5f5f5] p-3 dark:bg-[#111622]">
                                            <div className="text-[10px] text-[#8b8b8b]">Open</div>
                                            <div className="mt-0.5 font-semibold text-[#070709] dark:text-white">
                                                {activeCandle.open.toLocaleString("en-IN")}
                                            </div>
                                        </div>
                                        <div className="rounded-[12px] bg-[#f5f5f5] p-3 dark:bg-[#111622]">
                                            <div className="text-[10px] text-[#8b8b8b]">Bar Δ%</div>
                                            <div
                                                className={`mt-0.5 font-semibold ${
                                                    activeCandle.priceDeltaPct >= 0
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : "text-rose-600 dark:text-rose-400"
                                                }`}
                                            >
                                                {activeCandle.priceDeltaPct >= 0 ? "+" : ""}
                                                {activeCandle.priceDeltaPct.toFixed(2)}%
                                            </div>
                                        </div>
                                        <div className="rounded-[12px] bg-[#f5f5f5] p-3 dark:bg-[#111622]">
                                            <div className="text-[10px] text-[#8b8b8b]">
                                                Low – High
                                            </div>
                                            <div className="mt-0.5 font-semibold text-[#070709] dark:text-slate-200">
                                                {activeCandle.low} – {activeCandle.high}
                                            </div>
                                        </div>
                                        <div className="rounded-[12px] bg-[#f5f5f5] p-3 dark:bg-[#111622]">
                                            <div className="text-[10px] text-[#8b8b8b]">
                                                Sentiment
                                            </div>
                                            <div className="mt-0.5 font-semibold text-[#2597d0]">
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
                    <section className="letters-card p-5 sm:p-6">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-display text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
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
                                            className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                                                active
                                                    ? "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]"
                                                    : "border-[#bebecc] bg-white text-[#60606c] hover:text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-400 dark:hover:text-white"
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
                                            className={`flex w-full flex-col justify-between gap-2 rounded-[12px] border p-3.5 text-left transition-all sm:flex-row sm:items-center ${
                                                selected
                                                    ? "border-[#070709] bg-[#d7e6f5]/45 dark:border-[#2597d0]/40 dark:bg-[#131e2c]"
                                                    : "border-[#e5e5ed] bg-[#f5f5f5]/70 hover:border-[#bebecc] dark:border-[#1e2738] dark:bg-[#111622] dark:hover:border-[#2f3d57]"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="rounded-full bg-[#070709] px-2.5 py-1 font-mono text-xs font-semibold text-white dark:bg-[#1c2536]">
                                                    {c.time}
                                                </span>
                                                <span
                                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getOiBadgeClasses(
                                                        c.buildupType
                                                    )}`}
                                                >
                                                    {c.buildupType}
                                                </span>
                                                <span className="text-xs text-[#60606c] dark:text-slate-300">
                                                    {c.note}
                                                </span>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-4 font-mono text-xs font-semibold tabular-nums">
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
                                                <span className="text-[#2597d0]">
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
