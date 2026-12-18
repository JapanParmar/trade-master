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
        fill: "#2597d0",
        badge: "border-[#2597d0]/40 bg-[#d7e6f5]/60 text-[#070709] dark:border-[#2597d0]/35 dark:bg-[#2597d0]/15 dark:text-sky-300",
        text: "text-[#2597d0]",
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
            <section className="letters-card flex flex-col gap-4 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                            <span>01 · Time-Sliced Options Flow</span>
                        </span>
                        <span className="rounded-full border border-[#bebecc] bg-[#f5f5f5] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#070709] dark:border-[#283144] dark:bg-[#141a26] dark:text-slate-200">
                            Yahoo 15m Live
                        </span>
                        <span className="font-mono text-[11px] text-[#8b8b8b]">
                            {updatedIst}
                        </span>
                    </div>
                    <h1 className="font-display text-2xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[34px] dark:text-white">
                        Option Clock
                    </h1>
                    <p className="max-w-2xl text-[14px] leading-[1.49] text-[#60606c] sm:text-[15px] dark:text-slate-400">
                        Select any market-day time slice on the dial to inspect intraday index
                        expansion and ATM strike Call/Put positioning.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {spotPrice > 0 && (
                        <div className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-4 py-2 font-mono text-xs font-semibold dark:border-[#242e42] dark:bg-[#131823]">
                            <span className="text-[#070709] dark:text-white">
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
                        className="inline-flex h-10 items-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] p-1 dark:border-[#242e42] dark:bg-[#131822]"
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
                                    className={`h-full rounded-full px-3.5 font-mono text-xs font-semibold transition-all ${
                                        active
                                            ? "bg-[#070709] text-white shadow-[var(--shadow-subtle-2)] dark:bg-white dark:text-[#070709]"
                                            : "text-[#60606c] hover:text-[#070709] dark:text-slate-400 dark:hover:text-white"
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
                        aria-label="Reload option clock"
                        className="letters-pill-ghost h-10 w-10 border-[#bebecc] text-sm text-[#2597d0] dark:border-[#263044]"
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
                    <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                        {slots.map((slot) => {
                            const active = slot.id === activeSlot.id;
                            const tone = getBiasTone(slot.dominantBias);
                            return (
                                <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => setSelectedSlotId(slot.id)}
                                    className={`rounded-[16px] border p-3.5 text-left transition-all ${
                                        active
                                            ? "border-[#070709] bg-[#070709] text-white shadow-[var(--shadow-subtle-2)] dark:border-white dark:bg-[#162133]"
                                            : "border-[#e5e5ed] bg-white hover:border-[#bebecc] dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-[#34425c]"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="font-mono text-[11px] font-semibold">
                                            {slot.windowLabel}
                                        </span>
                                        <span
                                            className="h-2 w-2 rounded-full"
                                            style={{ backgroundColor: tone.fill }}
                                        />
                                    </div>
                                    <div
                                        className={`mt-1 truncate text-[11px] font-medium ${
                                            active
                                                ? "text-white/75"
                                                : "text-[#60606c] dark:text-slate-400"
                                        }`}
                                    >
                                        {slot.sessionPhase}
                                    </div>
                                    <div className="mt-2 flex items-center justify-between font-mono text-[11px] font-semibold tabular-nums">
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
                                        <span className={active ? "text-white/70" : "text-[#8b8b8b]"}>
                                            {slot.barCount} bars
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </section>

                    {/* Main Interactive Clock + Institutional Flow Breakdown */}
                    <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                        <div className="letters-card flex flex-col items-center justify-center p-6 xl:col-span-5">
                            <div className="mb-3 flex w-full items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-[#60606c] dark:text-slate-400">
                                    Interactive Market Clock
                                </span>
                                <span className="text-[11px] text-[#8b8b8b]">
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
                                        className="text-[#e5e5ed] dark:text-[#1d2638]"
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
                                                    fillOpacity={isSelected ? 0.92 : 0.25}
                                                    stroke={tone.fill}
                                                    strokeWidth={isSelected ? 2 : 1}
                                                />
                                                <text
                                                    x={labelPos.x}
                                                    y={labelPos.y - 3}
                                                    textAnchor="middle"
                                                    className={`fill-current font-mono text-[10px] font-bold ${
                                                        isSelected
                                                            ? "text-[#070709]"
                                                            : "text-[#070709] dark:text-slate-200"
                                                    }`}
                                                >
                                                    {slot.id.split("-")[0]}
                                                </text>
                                                <text
                                                    x={labelPos.x}
                                                    y={labelPos.y + 9}
                                                    textAnchor="middle"
                                                    className={`fill-current font-mono text-[9px] font-semibold ${
                                                        isSelected
                                                            ? "text-[#070709]"
                                                            : "text-[#60606c] dark:text-slate-400"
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
                                        className="fill-[#f5f5f5] stroke-[#e5e5ed] dark:fill-[#111724] dark:stroke-[#263147]"
                                        strokeWidth="1.5"
                                    />
                                    <text
                                        x="160"
                                        y="140"
                                        textAnchor="middle"
                                        className="fill-current font-mono text-[10px] font-semibold text-[#60606c] dark:text-slate-400"
                                    >
                                        {selectedIndex}
                                    </text>
                                    <text
                                        x="160"
                                        y="160"
                                        textAnchor="middle"
                                        className="fill-current font-mono text-[13px] font-bold text-[#070709] dark:text-white"
                                    >
                                        {activeSlot.windowLabel}
                                    </text>
                                    <text
                                        x="160"
                                        y="179"
                                        textAnchor="middle"
                                        className={`fill-current font-mono text-[11px] font-bold ${activeTone.text}`}
                                    >
                                        {activeSlot.dominantBias.toUpperCase()}
                                    </text>
                                    <text
                                        x="160"
                                        y="196"
                                        textAnchor="middle"
                                        className="fill-current font-mono text-[10px] font-semibold text-[#60606c] dark:text-slate-400"
                                    >
                                        {inrFmt.format(activeSlot.closePrice)}
                                    </text>
                                </svg>
                            </div>
                        </div>

                        <div className="letters-card flex flex-col justify-between gap-4 p-6 xl:col-span-7">
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5ed] pb-4 dark:border-[#1e2738]">
                                    <div>
                                        <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                            {activeSlot.sessionPhase} · {activeSlot.windowLabel}
                                        </div>
                                        <h2 className="font-display mt-0.5 text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                            {activeSlot.headlineMove}
                                        </h2>
                                    </div>
                                    <span
                                        className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold ${activeTone.badge}`}
                                    >
                                        {activeSlot.dominantBias}
                                    </span>
                                </div>

                                <p className="text-[14px] leading-[1.49] text-[#60606c] dark:text-slate-300">
                                    {activeSlot.playerSummary}
                                </p>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <div className="rounded-[12px] bg-[#f5f5f5] p-3.5 dark:bg-[#121723]">
                                        <div className="text-[10.5px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                            Bullish Impulse
                                        </div>
                                        <div className="mt-1 font-mono text-base font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                                            {activeSlot.bullishVolPct}%
                                        </div>
                                    </div>
                                    <div className="rounded-[12px] bg-[#f5f5f5] p-3.5 dark:bg-[#121723]">
                                        <div className="text-[10.5px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                            Bearish Impulse
                                        </div>
                                        <div className="mt-1 font-mono text-base font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                                            {activeSlot.bearishVolPct}%
                                        </div>
                                    </div>
                                    <div className="col-span-2 rounded-[12px] bg-[#f5f5f5] p-3.5 sm:col-span-1 dark:bg-[#121723]">
                                        <div className="text-[10.5px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                            Window Return
                                        </div>
                                        <div
                                            className={`mt-1 font-mono text-base font-semibold tabular-nums ${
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

                            <div className="overflow-hidden rounded-[12px] border border-[#e5e5ed] dark:border-[#1f283a]">
                                <div className="flex items-center justify-between border-b border-[#e5e5ed] bg-[#f5f5f5] px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#60606c] dark:border-[#1f283a] dark:bg-[#111622] dark:text-slate-400">
                                    <span>Strike-Wise Call Supply vs Put Support</span>
                                    <span className="font-mono text-[10px] text-[#8b8b8b]">
                                        Mirrored Flow Bars
                                    </span>
                                </div>
                                <div className="divide-y divide-[#e5e5ed] dark:divide-[#1a2232]">
                                    {activeSlot.strikes.map((row) => (
                                        <div
                                            key={row.strike}
                                            className="grid grid-cols-12 items-center gap-2 px-3.5 py-2.5 text-xs hover:bg-[#f5f5f5]/60 dark:hover:bg-[#121824]"
                                        >
                                            <div className="col-span-4 flex flex-col items-end gap-1">
                                                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-rose-600 dark:text-rose-400">
                                                    <span className="hidden sm:inline">{row.callAction}</span>
                                                    <span className="font-mono">{row.callFlowScore}</span>
                                                </div>
                                                <div className="flex h-1.5 w-full justify-end overflow-hidden rounded-full bg-[#f5f5f5] dark:bg-[#1c2436]">
                                                    <div
                                                        style={{ width: `${row.callFlowScore}%` }}
                                                        className="h-full rounded-full bg-rose-500"
                                                    />
                                                </div>
                                            </div>

                                            <div className="col-span-4 text-center">
                                                <span className="inline-block rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 py-1 font-mono text-xs font-semibold text-[#070709] dark:border-[#263147] dark:bg-[#141b29] dark:text-white">
                                                    {inrFmt.format(row.strike)}
                                                </span>
                                            </div>

                                            <div className="col-span-4 flex flex-col items-start gap-1">
                                                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                    <span className="font-mono">{row.putFlowScore}</span>
                                                    <span className="hidden sm:inline">{row.putAction}</span>
                                                </div>
                                                <div className="flex h-1.5 w-full justify-start overflow-hidden rounded-full bg-[#f5f5f5] dark:bg-[#1c2436]">
                                                    <div
                                                        style={{ width: `${row.putFlowScore}%` }}
                                                        className="h-full rounded-full bg-emerald-600"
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
