"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { LiveIntradayBar } from "@/app/api/yahoo-intraday/route";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import {
    buildLiveOptionClockFromBars,
    type OptionClockSlot,
    type OptionIndexSymbol,
} from "@/lib/tradingDeskLive";

const INDEX_OPTIONS: OptionIndexSymbol[] = ["NIFTY", "BANKNIFTY", "FINNIFTY"];
const inrFmt = new Intl.NumberFormat("en-IN");

interface IntradayApiResponse {
    ok: boolean;
    index: string;
    spotPrice: number;
    previousClose: number;
    changePercent: number;
    fetchedAt: string;
    bars: LiveIntradayBar[];
}

function polarToCartesian(
    cx: number,
    cy: number,
    r: number,
    angleDeg: number
): { x: number; y: number } {
    const rad = (angleDeg * Math.PI) / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad),
    };
}

function describeAnnularSector(
    cx: number,
    cy: number,
    innerR: number,
    outerR: number,
    startDeg: number,
    endDeg: number
): string {
    const gap = 2.5;
    const s = startDeg + gap;
    const e = endDeg - gap;
    const p1 = polarToCartesian(cx, cy, outerR, s);
    const p2 = polarToCartesian(cx, cy, outerR, e);
    const p3 = polarToCartesian(cx, cy, innerR, e);
    const p4 = polarToCartesian(cx, cy, innerR, s);
    const largeArc = e - s <= 180 ? "0" : "1";

    return [
        `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
        `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
        `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
        `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
        "Z",
    ].join(" ");
}

function getBiasTone(bias: OptionClockSlot["dominantBias"]) {
    if (bias === "Bullish") {
        return {
            fill: "#10b981",
            badge: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
            text: "text-emerald-700 dark:text-emerald-400",
        };
    }
    if (bias === "Bearish") {
        return {
            fill: "#f43f5e",
            badge: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300",
            text: "text-rose-600 dark:text-rose-400",
        };
    }
    return {
        fill: "#f59e0b",
        badge: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
        text: "text-amber-600 dark:text-amber-300",
    };
}

export default function OptionClockModule() {
    const [selectedIndex, setSelectedIndex] = useState<OptionIndexSymbol>("NIFTY");
    const [bars, setBars] = useState<LiveIntradayBar[]>([]);
    const [spotPrice, setSpotPrice] = useState<number>(0);
    const [spotChangePct, setSpotChangePct] = useState<number>(0);
    const [fetchedAt, setFetchedAt] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [reloadNonce, setReloadNonce] = useState(0);

    useEffect(() => {
        let cancelled = false;
        async function fetchIntraday() {
            try {
                const res = await fetch(
                    `/api/yahoo-intraday?index=${encodeURIComponent(selectedIndex)}&interval=15m`,
                    { cache: "no-store" }
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const json = (await res.json()) as IntradayApiResponse;
                if (!json.ok || json.bars.length === 0) {
                    throw new Error("No intraday bars available");
                }
                if (cancelled) return;
                setBars(json.bars);
                setSpotPrice(json.spotPrice);
                setSpotChangePct(json.changePercent);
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
        void fetchIntraday();
        return () => {
            cancelled = true;
        };
    }, [selectedIndex, reloadNonce]);

    const triggerReload = useCallback(() => {
        setLoading(true);
        setHasError(false);
        setReloadNonce((n) => n + 1);
    }, []);

    const slots = useMemo(
        () => buildLiveOptionClockFromBars(selectedIndex, bars, spotPrice),
        [selectedIndex, bars, spotPrice]
    );

    const defaultSlotId = useMemo(() => {
        const traded = slots.filter((s) => s.barCount > 0);
        return (traded[traded.length - 1] ?? slots[0]).id;
    }, [slots]);

    const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
    const activeSlot = useMemo(
        () =>
            slots.find((s) => s.id === (selectedSlotId ?? defaultSlotId)) ??
            slots[0],
        [slots, selectedSlotId, defaultSlotId]
    );

    const activeTone = getBiasTone(activeSlot.dominantBias);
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
            {/* Header + Index Selector */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between dark:border-[#222b3c] dark:bg-[#0d1118]">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                            01 · Live Time-Sliced Options &amp; Spot Flow
                        </span>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            YAHOO 15M LIVE
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                            {updatedIst}
                        </span>
                    </div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                        Option Clock
                    </h1>
                    <p className="text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                        Select any market-day time slice on the clock dial to inspect live intraday index expansion and ATM strike Call/Put flow posture.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {spotPrice > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-extrabold dark:border-[#242e42] dark:bg-[#131823]">
                            <span className="text-slate-950 dark:text-white">
                                {inrFmt.format(spotPrice)}
                            </span>{" "}
                            <span
                                className={
                                    spotChangePct >= 0
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }
                            >
                                {spotChangePct >= 0 ? "+" : ""}
                                {spotChangePct.toFixed(2)}%
                            </span>
                        </div>
                    )}

                    <div
                        role="group"
                        aria-label="Select option index"
                        className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#242e42] dark:bg-[#131822]"
                    >
                        {INDEX_OPTIONS.map((idx) => {
                            const active = selectedIndex === idx;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                        setSelectedSlotId(null);
                                        setLoading(true);
                                        setHasError(false);
                                        setSelectedIndex(idx);
                                    }}
                                    className={`h-full rounded-lg px-3.5 font-mono text-xs font-extrabold transition-all ${
                                        active
                                            ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                            : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                                    }`}
                                >
                                    {idx}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={triggerReload}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-800 hover:bg-slate-50 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-100"
                    >
                        ↻
                    </button>
                </div>
            </section>

            {loading ? (
                <DeskSkeleton rows={4} />
            ) : hasError || bars.length === 0 ? (
                <DeskEmptyState
                    title={`Unable to load live intraday bars for ${selectedIndex}`}
                    description="Yahoo Finance intraday feed did not return bars right now. Retry to fetch the latest session data."
                    onReset={triggerReload}
                />
            ) : (
                <>
                    {/* Timeframe Quick Scrubber Strip */}
                    <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                        {slots.map((slot) => {
                            const active = slot.id === activeSlot.id;
                            const tone = getBiasTone(slot.dominantBias);
                            return (
                                <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => setSelectedSlotId(slot.id)}
                                    className={`rounded-xl border p-3 text-left transition-all ${
                                        active
                                            ? "border-emerald-500 bg-slate-950 text-white shadow-sm dark:border-emerald-400 dark:bg-[#162133]"
                                            : "border-slate-200/90 bg-white hover:border-slate-400 dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-[#34425c]"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="font-mono text-[11px] font-extrabold">
                                            {slot.windowLabel}
                                        </span>
                                        <span
                                            className="h-2 w-2 rounded-full"
                                            style={{ backgroundColor: tone.fill }}
                                        />
                                    </div>
                                    <div
                                        className={`mt-1 truncate text-[11px] font-bold ${
                                            active
                                                ? "text-slate-300"
                                                : "text-slate-500 dark:text-slate-400"
                                        }`}
                                    >
                                        {slot.sessionPhase}
                                    </div>
                                    <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] font-extrabold tabular-nums">
                                        <span
                                            className={
                                                slot.spotMovePct >= 0
                                                    ? active
                                                        ? "text-emerald-400"
                                                        : "text-emerald-700 dark:text-emerald-400"
                                                    : active
                                                      ? "text-rose-400"
                                                      : "text-rose-600 dark:text-rose-400"
                                            }
                                        >
                                            {slot.spotMovePct >= 0 ? "+" : ""}
                                            {slot.spotMovePct.toFixed(2)}%
                                        </span>
                                        <span className={active ? "text-slate-300" : "text-slate-400"}>
                                            {slot.barCount} bars
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </section>

                    {/* Main Interactive Clock + Institutional Flow Breakdown */}
                    <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm xl:col-span-5 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="mb-3 flex w-full items-center justify-between">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Interactive Market Clock
                                </span>
                                <span className="text-[11px] font-semibold text-slate-400">
                                    Click any wedge
                                </span>
                            </div>

                            <div className="relative w-full max-w-[330px]">
                                <svg
                                    viewBox="0 0 320 320"
                                    className="h-auto w-full select-none"
                                    role="img"
                                    aria-label={`${selectedIndex} interactive option clock`}
                                >
                                    <circle
                                        cx="160"
                                        cy="160"
                                        r="146"
                                        fill="none"
                                        stroke="currentColor"
                                        className="text-slate-200 dark:text-[#1d2638]"
                                        strokeWidth="1.5"
                                    />

                                    {slots.map((slot) => {
                                        const isSelected = slot.id === activeSlot.id;
                                        const tone = getBiasTone(slot.dominantBias);
                                        const path = describeAnnularSector(
                                            160,
                                            160,
                                            84,
                                            isSelected ? 140 : 132,
                                            slot.startAngleDeg,
                                            slot.endAngleDeg
                                        );
                                        const midDeg =
                                            (slot.startAngleDeg + slot.endAngleDeg) / 2;
                                        const labelPos = polarToCartesian(
                                            160,
                                            160,
                                            110,
                                            midDeg
                                        );

                                        return (
                                            <g
                                                key={slot.id}
                                                onClick={() => setSelectedSlotId(slot.id)}
                                                className="cursor-pointer transition-all duration-150"
                                            >
                                                <path
                                                    d={path}
                                                    fill={tone.fill}
                                                    fillOpacity={isSelected ? 0.92 : 0.28}
                                                    stroke={tone.fill}
                                                    strokeWidth={isSelected ? 2 : 1}
                                                />
                                                <text
                                                    x={labelPos.x}
                                                    y={labelPos.y - 3}
                                                    textAnchor="middle"
                                                    className={`fill-current font-mono text-[10px] font-extrabold ${
                                                        isSelected
                                                            ? "text-slate-950"
                                                            : "text-slate-700 dark:text-slate-200"
                                                    }`}
                                                >
                                                    {slot.id.split("-")[0]}
                                                </text>
                                                <text
                                                    x={labelPos.x}
                                                    y={labelPos.y + 9}
                                                    textAnchor="middle"
                                                    className={`fill-current font-mono text-[9px] font-bold ${
                                                        isSelected
                                                            ? "text-slate-900"
                                                            : "text-slate-500 dark:text-slate-400"
                                                    }`}
                                                >
                                                    {slot.spotMovePct >= 0 ? "+" : ""}
                                                    {slot.spotMovePct.toFixed(2)}%
                                                </text>
                                            </g>
                                        );
                                    })}

                                    <circle
                                        cx="160"
                                        cy="160"
                                        r="74"
                                        className="fill-slate-50 stroke-slate-200 dark:fill-[#111724] dark:stroke-[#263147]"
                                        strokeWidth="1.5"
                                    />
                                    <text
                                        x="160"
                                        y="140"
                                        textAnchor="middle"
                                        className="fill-current font-mono text-[10px] font-extrabold text-slate-500 dark:text-slate-400"
                                    >
                                        {selectedIndex}
                                    </text>
                                    <text
                                        x="160"
                                        y="160"
                                        textAnchor="middle"
                                        className="fill-current font-mono text-[13px] font-extrabold text-slate-950 dark:text-white"
                                    >
                                        {activeSlot.windowLabel}
                                    </text>
                                    <text
                                        x="160"
                                        y="179"
                                        textAnchor="middle"
                                        className={`fill-current font-mono text-[11px] font-extrabold ${activeTone.text}`}
                                    >
                                        {activeSlot.dominantBias.toUpperCase()}
                                    </text>
                                    <text
                                        x="160"
                                        y="196"
                                        textAnchor="middle"
                                        className="fill-current font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400"
                                    >
                                        {inrFmt.format(activeSlot.closePrice)}
                                    </text>
                                </svg>
                            </div>
                        </div>

                        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm xl:col-span-7 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-[#1e2738]">
                                    <div>
                                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                            {activeSlot.sessionPhase} · {activeSlot.windowLabel}
                                        </div>
                                        <h2 className="font-display mt-0.5 text-lg font-extrabold text-slate-950 sm:text-xl dark:text-white">
                                            {activeSlot.headlineMove}
                                        </h2>
                                    </div>
                                    <span
                                        className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-extrabold ${activeTone.badge}`}
                                    >
                                        {activeSlot.dominantBias}
                                    </span>
                                </div>

                                <p className="text-xs font-medium leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                                    {activeSlot.playerSummary}
                                </p>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-[#1f283a] dark:bg-[#121723]">
                                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                            Bullish Impulse
                                        </div>
                                        <div className="mt-1 font-mono text-base font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
                                            {activeSlot.bullishVolPct}%
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-[#1f283a] dark:bg-[#121723]">
                                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                            Bearish Impulse
                                        </div>
                                        <div className="mt-1 font-mono text-base font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
                                            {activeSlot.bearishVolPct}%
                                        </div>
                                    </div>
                                    <div className="col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 sm:col-span-1 dark:border-[#1f283a] dark:bg-[#121723]">
                                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                            Window Spot Return
                                        </div>
                                        <div
                                            className={`mt-1 font-mono text-base font-extrabold tabular-nums ${
                                                activeSlot.spotMovePct >= 0
                                                    ? "text-emerald-700 dark:text-emerald-400"
                                                    : "text-rose-600 dark:text-rose-400"
                                            }`}
                                        >
                                            {activeSlot.spotMovePct >= 0 ? "+" : ""}
                                            {activeSlot.spotMovePct.toFixed(2)}%
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-xl border border-slate-200/80 dark:border-[#1f283a]">
                                <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-[#1f283a] dark:bg-[#111622] dark:text-slate-400">
                                    <span>Strike-Wise Call Supply vs Put Support</span>
                                    <span className="font-mono text-[10px] text-slate-400">
                                        Mirrored Pressure Bars
                                    </span>
                                </div>
                                <div className="divide-y divide-slate-200/70 dark:divide-[#1a2232]">
                                    {activeSlot.strikes.map((row) => (
                                        <div
                                            key={row.strike}
                                            className="grid grid-cols-12 items-center gap-2 px-3 py-2.5 text-xs hover:bg-slate-50/70 dark:hover:bg-[#121824]"
                                        >
                                            {/* Left: Call Flow Bar */}
                                            <div className="col-span-4 flex flex-col items-end gap-1">
                                                <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-rose-600 dark:text-rose-400">
                                                    <span className="hidden sm:inline">{row.callAction}</span>
                                                    <span className="font-mono">{row.callFlowScore}</span>
                                                </div>
                                                <div className="flex h-1.5 w-full justify-end overflow-hidden rounded-full bg-slate-200 dark:bg-[#1c2436]">
                                                    <div
                                                        style={{ width: `${row.callFlowScore}%` }}
                                                        className="h-full rounded-full bg-rose-500"
                                                    />
                                                </div>
                                            </div>

                                            {/* Center: Strike */}
                                            <div className="col-span-4 text-center">
                                                <span className="inline-block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-extrabold text-slate-950 dark:border-[#263147] dark:bg-[#141b29] dark:text-white">
                                                    {inrFmt.format(row.strike)}
                                                </span>
                                            </div>

                                            {/* Right: Put Flow Bar */}
                                            <div className="col-span-4 flex flex-col items-start gap-1">
                                                <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                                                    <span className="font-mono">{row.putFlowScore}</span>
                                                    <span className="hidden sm:inline">{row.putAction}</span>
                                                </div>
                                                <div className="flex h-1.5 w-full justify-start overflow-hidden rounded-full bg-slate-200 dark:bg-[#1c2436]">
                                                    <div
                                                        style={{ width: `${row.putFlowScore}%` }}
                                                        className="h-full rounded-full bg-emerald-500"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
