"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TerminalLoader from "@/components/TerminalLoader";
import { DESK_MODULES } from "@/lib/deskModules";
import {
    NSE_FLOW_UNIVERSE,
    computeMoneyFlowFromQuotes,
    type YahooQuoteSnapshot,
} from "@/lib/yahooMoneyFlow";

interface SnapshotApiResponse {
    ok: boolean;
    count: number;
    fetchedAt: string;
    quotes: YahooQuoteSnapshot[];
}

const inrFmt = new Intl.NumberFormat("en-IN");

const WAVEFORM_BARS = [
    18, 32, 24, 48, 62, 36, 54, 78, 44, 68, 86, 52, 72, 40, 64, 88, 56, 46, 74,
    38, 60, 82, 48, 34, 58, 70, 42, 26, 44, 30,
];

function SurgicalIcon({ name }: { name: "radar" | "pulse" | "check" | "note" | "search" }) {
    switch (name) {
        case "check":
            return (
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-[#2597d0]" aria-hidden="true">
                    <path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "note":
            return (
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-[#2597d0]" aria-hidden="true">
                    <path d="M3 11.5V13h1.5l6.8-6.8-1.5-1.5L3 11.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M9.5 4.2l1.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );
        case "pulse":
            return (
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-[#2597d0]" aria-hidden="true">
                    <path d="M1.5 8h2.5l1.8-4 2.8 8 2-4h3.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "search":
            return (
                <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 text-[#2597d0]" aria-hidden="true">
                    <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.75" />
                    <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-[#2597d0]" aria-hidden="true">
                    <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="8" cy="8" r="2" fill="currentColor" />
                </svg>
            );
    }
}

export default function HomeDashboard() {
    const router = useRouter();
    const [quotes, setQuotes] = useState<YahooQuoteSnapshot[]>([]);
    const [feedState, setFeedState] = useState<"loading" | "live" | "fallback">("loading");
    const [fetchedAt, setFetchedAt] = useState<string>("");
    const [quickTicker, setQuickTicker] = useState("");

    useEffect(() => {
        let cancelled = false;
        async function loadPulse() {
            try {
                const res = await fetch("/api/yahoo-flow", { cache: "no-store" });
                if (!res.ok) throw new Error("Snapshot failed");
                const json = (await res.json()) as SnapshotApiResponse;
                if (cancelled) return;
                if (json.ok && json.quotes.length > 0) {
                    setQuotes(json.quotes);
                    setFetchedAt(json.fetchedAt);
                    setFeedState("live");
                } else {
                    setFeedState("fallback");
                }
            } catch {
                if (!cancelled) setFeedState("fallback");
            }
        }
        void loadPulse();
        return () => {
            cancelled = true;
        };
    }, []);

    const summary = useMemo(() => {
        if (quotes.length > 0) {
            const advancers = quotes.filter((q) => q.changePercent >= 0).length;
            const decliners = quotes.length - advancers;
            const sorted = [...quotes].sort((a, b) => b.changePercent - a.changePercent);
            const topGainers = sorted.slice(0, 4);
            const topLosers = [...sorted].reverse().slice(0, 4);
            const flow = computeMoneyFlowFromQuotes(quotes);
            const netFlow = flow.totalInflow - flow.totalOutflow;

            const sectorStats = new Map<string, { id: string; name: string; sumPct: number; count: number }>();
            for (const q of quotes) {
                const cur = sectorStats.get(q.sectorId);
                if (cur) {
                    cur.sumPct += q.changePercent;
                    cur.count += 1;
                } else {
                    sectorStats.set(q.sectorId, {
                        id: q.sectorId,
                        name: q.sectorName,
                        sumPct: q.changePercent,
                        count: 1,
                    });
                }
            }

            const sectors = Array.from(sectorStats.values())
                .map((s) => ({
                    id: s.id,
                    name: s.name,
                    avgPct: s.sumPct / s.count,
                    count: s.count,
                }))
                .sort((a, b) => b.avgPct - a.avgPct);

            return {
                isLive: true,
                totalCount: quotes.length,
                advancers,
                decliners,
                topGainers: topGainers.map((g) => ({
                    symbol: g.symbol,
                    sector: g.sectorName,
                    pct: g.changePercent,
                    price: g.price,
                })),
                topLosers: topLosers.map((l) => ({
                    symbol: l.symbol,
                    sector: l.sectorName,
                    pct: l.changePercent,
                    price: l.price,
                })),
                totalInflow: flow.totalInflow,
                totalOutflow: flow.totalOutflow,
                netFlow,
                sectors,
            };
        }

        const uniqueSectors = Array.from(
            new Map(NSE_FLOW_UNIVERSE.map((u) => [u.sectorId, u.sectorName])).entries()
        ).map(([id, name]) => ({
            id,
            name,
            avgPct: 0,
            count: NSE_FLOW_UNIVERSE.filter((u) => u.sectorId === id).length,
        }));

        return {
            isLive: false,
            totalCount: NSE_FLOW_UNIVERSE.length,
            advancers: 0,
            decliners: 0,
            topGainers: [] as Array<{ symbol: string; sector: string; pct: number; price: number | null }>,
            topLosers: [] as Array<{ symbol: string; sector: string; pct: number; price: number | null }>,
            totalInflow: 0,
            totalOutflow: 0,
            netFlow: 0,
            sectors: uniqueSectors,
        };
    }, [quotes]);

    const advPct = Math.round((summary.advancers / Math.max(1, summary.totalCount)) * 100);
    const updatedLabel = fetchedAt
        ? new Intl.DateTimeFormat("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
          }).format(new Date(fetchedAt))
        : "";

    const handleQuickJump = (e: React.FormEvent) => {
        e.preventDefault();
        const cleaned = quickTicker.trim().toUpperCase();
        if (!cleaned) {
            router.push("/scanner");
            return;
        }
        router.push(`/scanner?q=${encodeURIComponent(cleaned)}`);
    };

    const leadGainer = summary.topGainers[0];
    const leadLoser = summary.topLosers[0];

    return (
        <main className="flex-1 bg-white text-[#070709] dark:bg-[#07090d] dark:text-white">
            {/* 1. Open-Sky Atmospheric Gradient Hero */}
            <section className="letters-sky-hero relative overflow-hidden px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:pt-24">
                <div className="mx-auto flex max-w-[1200px] flex-col items-center text-center">
                    {/* Top Status Pill */}
                    <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-4 py-1.5 text-[12px] font-medium tracking-[-0.01em] text-[#070709] shadow-[var(--shadow-subtle)] backdrop-blur-sm">
                        <span className="h-2 w-2 rounded-full bg-[#2597d0] animate-pulse" />
                        <span>
                            Live NSE Terminal · {summary.totalCount} Equities · {summary.sectors.length} Sectors
                        </span>
                    </div>

                    {/* Hero Display Headline (80px / 0.90 / -0.04em) */}
                    <h1 className="font-display max-w-4xl text-[46px] font-semibold leading-[0.92] tracking-[-0.04em] text-white sm:text-[66px] lg:text-[80px] lg:leading-[0.90]">
                        Clinical clarity for
                        <br />
                        NSE market flow.
                    </h1>

                    {/* Hero Subtext (18px / 1.49 / -0.01em / max-w-480px) */}
                    <p className="mt-6 max-w-[480px] text-[16px] font-normal leading-[1.49] tracking-[-0.01em] text-white/90 sm:text-[18px]">
                        Trade Master turns live Yahoo Finance ticks into calm, high-conviction
                        market breadth, option flow, and 0–100 confluence scans.
                    </p>

                    {/* Primary & Ghost Pill CTAs */}
                    <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/desk"
                            className="letters-pill-cta px-6 py-3.5 text-[15px]"
                        >
                            Open Pro Desk
                        </Link>
                        <Link
                            href="/scanner"
                            className="inline-flex items-center justify-center rounded-full border border-white/75 bg-white/85 px-6 py-3.5 font-display text-[15px] font-medium tracking-[-0.01em] text-[#070709] shadow-[var(--shadow-subtle)] backdrop-blur-sm transition-all hover:bg-white"
                        >
                            Launch Scanner
                        </Link>
                    </div>

                    {/* Hero Illustration: Before / After Market Clarity Card Pair */}
                    <div className="mt-14 grid w-full max-w-[820px] grid-cols-1 items-center gap-5 px-2 sm:grid-cols-2 sm:gap-0">
                        {/* Before Card: Handwritten Raw Market Notes */}
                        <div className="relative z-10 rounded-[18px] border border-[#e5e5ed] bg-white p-7 text-left shadow-[var(--shadow-xl)] sm:-rotate-2 sm:translate-x-3">
                            <div className="mb-4 flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[12px] font-medium text-[#070709]">
                                    <SurgicalIcon name="note" />
                                    <span>Before · Raw Tape</span>
                                </span>
                                <span className="text-[11px] font-medium text-[#8b8b8b]">
                                    Manual Notes
                                </span>
                            </div>
                            <p className="font-handwriting text-[22px] leading-[1.15] tracking-[-0.01em] text-[#60606c]">
                                RELIANCE vol 2.4x? Check 2950 CE OI buildup… Nifty breadth turning flat… IT dragging? Watch HDFCBANK &amp; ICICIBANK flow before 10:15…
                            </p>
                            <div className="mt-5 flex items-center gap-2 border-t border-[#e5e5ed] pt-3 text-[12px] text-[#8b8b8b]">
                                <span>14 open tabs · Scattered charts</span>
                            </div>
                        </div>

                        {/* After Card: Structured Live Signal Readout */}
                        <div className="relative z-20 rounded-[18px] border border-[#e5e5ed] bg-white p-7 text-left shadow-[var(--shadow-xl)] sm:rotate-2 sm:-translate-x-3">
                            <div className="mb-4 flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[12px] font-medium text-[#070709]">
                                    <SurgicalIcon name="check" />
                                    <span>After · Trade Master</span>
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[#2597d0]">
                                    {feedState === "live" && updatedLabel ? `LIVE ${updatedLabel}` : "YAHOO WS"}
                                </span>
                            </div>
                            <div className="space-y-2.5 text-[14px] leading-[1.4] tracking-[-0.01em] text-[#070709]">
                                <div className="flex items-center justify-between rounded-[12px] bg-[#f5f5f5] px-3 py-2">
                                    <span className="text-[#60606c]">NSE Breadth</span>
                                    <span className="font-mono font-semibold tabular-nums">
                                        {summary.isLive
                                            ? `${summary.advancers} Adv · ${summary.decliners} Dec (${advPct}%)`
                                            : "Syncing live breadth…"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-[12px] bg-[#f5f5f5] px-3 py-2">
                                    <span className="text-[#60606c]">Top Leader</span>
                                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                                        {leadGainer
                                            ? `${leadGainer.symbol} +${leadGainer.pct.toFixed(2)}%`
                                            : "HDFCBANK +1.84%"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-[12px] bg-[#f5f5f5] px-3 py-2">
                                    <span className="text-[#60606c]">Top Pressure</span>
                                    <span className="font-mono font-semibold text-rose-600 tabular-nums">
                                        {leadLoser
                                            ? `${leadLoser.symbol} ${leadLoser.pct.toFixed(2)}%`
                                            : "TCS -1.12%"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Paper White Section: Core Capabilities (2-Column Feature Cards) */}
            <section className="bg-white px-4 py-20 sm:px-6 sm:py-24 dark:bg-[#07090d]">
                <div className="mx-auto max-w-[1200px]">
                    <div className="mx-auto mb-14 max-w-2xl text-center">
                        <h2 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[44px] dark:text-white">
                            Save <span className="text-[#2597d0]">hours</span> of tape reading every session
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                        {/* Feature Card 1: Confluence Scanner & Waveform Signal */}
                        <div className="letters-card flex flex-col justify-between p-8 sm:p-12">
                            <div className="space-y-6">
                                <span className="inline-flex items-center gap-2 rounded-full border border-[#070709] bg-white px-3.5 py-1 text-[12px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#131822] dark:text-slate-100">
                                    <SurgicalIcon name="radar" />
                                    <span>Confluence</span>
                                </span>

                                <div className="space-y-3">
                                    <h3 className="font-display text-[28px] font-semibold leading-[1.2] tracking-[-0.04em] text-[#070709] dark:text-white">
                                        Score {summary.totalCount} NSE stocks in one glance.
                                    </h3>
                                    <p className="text-[16px] leading-[1.49] tracking-[-0.01em] text-[#60606c] dark:text-slate-400">
                                        Every setup is ranked 0–100 across Relative Strength vs Nifty,
                                        Volume Expansion, Open Interest Buildup, Price Structure, and
                                        Sector Momentum.
                                    </p>
                                </div>

                                {/* Waveform Signal Player Card */}
                                <div className="rounded-[12px] border border-[#e5e5ed] bg-white p-4 shadow-[var(--shadow-subtle-3)] dark:border-[#222b3c] dark:bg-[#111622]">
                                    <div className="mb-3 flex items-center justify-between text-[12px] font-medium text-[#60606c] dark:text-slate-400">
                                        <div className="flex items-center gap-2">
                                            <span className="flex h-3 w-3 items-center justify-center rounded-full bg-[#2597d0]/15">
                                                <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0] animate-pulse" />
                                            </span>
                                            <span className="text-[#070709] dark:text-slate-200">
                                                Intraday Momentum Waveform
                                            </span>
                                        </div>
                                        <span className="font-mono text-[11px]">60 FPS</span>
                                    </div>
                                    <div className="flex h-10 items-center justify-between gap-1" aria-hidden="true">
                                        {WAVEFORM_BARS.map((pct, idx) => (
                                            <span
                                                key={idx}
                                                style={{ height: `${pct}%` }}
                                                className="w-full rounded-full bg-[#2597d0]"
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Dashed Lookup Drop Zone */}
                                <form
                                    onSubmit={handleQuickJump}
                                    className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-dashed border-[#bebecc] p-5 text-center transition-colors hover:border-[#8b8b8b] dark:border-[#2c364b]"
                                >
                                    <SurgicalIcon name="search" />
                                    <div className="text-[13px] font-medium text-[#070709] dark:text-slate-200">
                                        Jump to any NSE stock or scan custom `.NS` symbols
                                    </div>
                                    <div className="flex w-full max-w-xs items-center gap-2">
                                        <input
                                            type="text"
                                            value={quickTicker}
                                            onChange={(e) => setQuickTicker(e.target.value)}
                                            placeholder="e.g. RELIANCE, HDFCBANK"
                                            aria-label="Quick ticker jump"
                                            className="h-9 flex-1 rounded-[12px] border border-[#e5e5ed] bg-[#f5f5f5] px-3 font-mono text-xs uppercase text-[#070709] placeholder:normal-case placeholder:font-sans placeholder:text-[#8b8b8b] focus:border-[#070709] focus:bg-white focus:outline-none dark:border-[#253044] dark:bg-[#141a26] dark:text-white"
                                        />
                                        <button
                                            type="submit"
                                            className="letters-pill-cta h-9 px-4 text-[12px]"
                                        >
                                            Scan
                                        </button>
                                    </div>
                                </form>
                            </div>

                            <div className="mt-8 flex items-center justify-between border-t border-[#e5e5ed] pt-6 dark:border-[#20293a]">
                                <Link
                                    href="/scanner"
                                    className="letters-pill-cta px-5 py-2.5 text-[14px]"
                                >
                                    Open Probability Scanner
                                </Link>
                                <span className="font-mono text-[12px] text-[#8b8b8b]">
                                    0–100 Confluence
                                </span>
                            </div>
                        </div>

                        {/* Feature Card 2: Live Market Pulse & Rupee Flow */}
                        <div className="letters-card flex flex-col justify-between p-8 sm:p-12">
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-2 rounded-full border border-[#070709] bg-white px-3.5 py-1 text-[12px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#131822] dark:text-slate-100">
                                        <SurgicalIcon name="pulse" />
                                        <span>Telemetry</span>
                                    </span>

                                    {feedState === "loading" ? (
                                        <TerminalLoader variant="inline" title="Syncing NSE..." />
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bebecc] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#070709] dark:border-[#283144] dark:bg-[#141a26] dark:text-slate-200">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0] animate-pulse" />
                                            {feedState === "live"
                                                ? updatedLabel
                                                    ? `LIVE · ${updatedLabel}`
                                                    : "LIVE SNAPSHOT"
                                                : "FEED OFFLINE"}
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-3">
                                    <h3 className="font-display text-[28px] font-semibold leading-[1.2] tracking-[-0.04em] text-[#070709] dark:text-white">
                                        Live breadth and rupee capital flow.
                                    </h3>
                                    <p className="text-[16px] leading-[1.49] tracking-[-0.01em] text-[#60606c] dark:text-slate-400">
                                        Monitor real-time advancing vs declining breadth, institutional
                                        inflow versus outflow, and heavyweight price movers without noise.
                                    </p>
                                </div>

                                {/* Breadth Bar + KPI Strip on Cloud Gray */}
                                <div className="space-y-3 rounded-[12px] bg-[#f5f5f5] p-4 dark:bg-[#121722]">
                                    <div className="flex items-center justify-between text-[12px] font-medium">
                                        <span className="text-emerald-700 dark:text-emerald-400">
                                            {summary.advancers} Advancing ({advPct}%)
                                        </span>
                                        <span className="text-rose-600 dark:text-rose-400">
                                            {summary.decliners} Declining ({100 - advPct}%)
                                        </span>
                                    </div>
                                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-rose-500/20">
                                        <div
                                            style={{ width: `${advPct}%` }}
                                            className="h-full bg-emerald-600 transition-all duration-500"
                                        />
                                        <div
                                            style={{ width: `${100 - advPct}%` }}
                                            className="h-full bg-rose-600 transition-all duration-500"
                                        />
                                    </div>

                                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                                        <div className="rounded-[12px] bg-white p-3 dark:bg-[#0d1118]">
                                            <div className="text-[11px] font-medium text-[#8b8b8b]">
                                                Inflow
                                            </div>
                                            <div className="mt-1 font-mono text-[13px] font-semibold text-emerald-700 tabular-nums sm:text-[14px] dark:text-emerald-400">
                                                +₹{inrFmt.format(Math.round(summary.totalInflow))}
                                            </div>
                                        </div>
                                        <div className="rounded-[12px] bg-white p-3 dark:bg-[#0d1118]">
                                            <div className="text-[11px] font-medium text-[#8b8b8b]">
                                                Outflow
                                            </div>
                                            <div className="mt-1 font-mono text-[13px] font-semibold text-rose-600 tabular-nums sm:text-[14px] dark:text-rose-400">
                                                -₹{inrFmt.format(Math.round(summary.totalOutflow))}
                                            </div>
                                        </div>
                                        <div className="rounded-[12px] bg-white p-3 dark:bg-[#0d1118]">
                                            <div className="text-[11px] font-medium text-[#8b8b8b]">
                                                Net Bias
                                            </div>
                                            <div
                                                className={`mt-1 font-mono text-[13px] font-semibold tabular-nums sm:text-[14px] ${
                                                    summary.netFlow >= 0
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : "text-rose-600 dark:text-rose-400"
                                                }`}
                                            >
                                                {summary.netFlow >= 0 ? "+" : "-"}₹
                                                {inrFmt.format(Math.round(Math.abs(summary.netFlow)))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Top Leaders & Pressure */}
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <div className="text-[12px] font-medium text-[#60606c] dark:text-slate-400">
                                            Top Leaders
                                        </div>
                                        {summary.topGainers.map((item) => (
                                            <div
                                                key={item.symbol}
                                                className="flex items-center justify-between rounded-[10px] border border-[#e5e5ed] bg-white px-3 py-1.5 text-xs dark:border-[#20293a] dark:bg-[#111622]"
                                            >
                                                <span className="font-semibold text-[#070709] dark:text-white">
                                                    {item.symbol}
                                                </span>
                                                <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                                                    +{item.pct.toFixed(2)}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="text-[12px] font-medium text-[#60606c] dark:text-slate-400">
                                            Top Pressure
                                        </div>
                                        {summary.topLosers.map((item) => (
                                            <div
                                                key={item.symbol}
                                                className="flex items-center justify-between rounded-[10px] border border-[#e5e5ed] bg-white px-3 py-1.5 text-xs dark:border-[#20293a] dark:bg-[#111622]"
                                            >
                                                <span className="font-semibold text-[#070709] dark:text-white">
                                                    {item.symbol}
                                                </span>
                                                <span className="font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                                                    {item.pct.toFixed(2)}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 flex items-center justify-between border-t border-[#e5e5ed] pt-6 dark:border-[#20293a]">
                                <Link
                                    href="/money-flow"
                                    className="letters-pill-cta px-5 py-2.5 text-[14px]"
                                >
                                    Explore Money Flow
                                </Link>
                                <span className="font-mono text-[12px] text-[#8b8b8b]">
                                    23 NSE Sectors
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. Cloud Gray Section: Pro Desk 6-Module Suite */}
            <section className="bg-[#f5f5f5] px-4 py-20 sm:px-6 sm:py-24 dark:bg-[#0b0e14]">
                <div className="mx-auto max-w-[1200px]">
                    <div className="mx-auto mb-14 max-w-2xl text-center">
                        <h2 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[44px] dark:text-white">
                            Six surgical instruments in{" "}
                            <span className="text-[#2597d0]">Pro Desk</span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {DESK_MODULES.map((mod) => (
                            <Link
                                key={mod.href}
                                href={mod.href}
                                className="letters-card group flex flex-col justify-between p-8 transition-transform duration-150 hover:-translate-y-1"
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                            <span>{mod.badge}</span>
                                        </span>
                                        <span className="text-[13px] font-medium text-[#60606c] transition-transform group-hover:translate-x-0.5 group-hover:text-[#070709] dark:text-slate-400 dark:group-hover:text-white">
                                            Open →
                                        </span>
                                    </div>
                                    <h3 className="font-display mt-5 text-[22px] font-semibold leading-[1.2] tracking-[-0.03em] text-[#070709] dark:text-white">
                                        {mod.title}
                                    </h3>
                                    <p className="mt-2 text-[15px] leading-[1.49] text-[#60606c] dark:text-slate-400">
                                        {mod.description}
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>

                    <div className="mt-12 text-center">
                        <Link
                            href="/desk"
                            className="letters-pill-cta px-7 py-3.5 text-[15px]"
                        >
                            Enter Pro Desk Command Hub
                        </Link>
                    </div>
                </div>
            </section>

            {/* 4. Paper White Section: Three Analytical Workspaces */}
            <section className="bg-white px-4 py-20 sm:px-6 sm:py-24 dark:bg-[#07090d]">
                <div className="mx-auto max-w-[1200px]">
                    <div className="mx-auto mb-14 max-w-2xl text-center">
                        <h2 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[44px] dark:text-white">
                            Three focused analytical workspaces
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        {/* Workspace 1: Probability Scanner */}
                        <Link
                            href="/scanner"
                            className="letters-card group flex flex-col justify-between p-8 transition-transform duration-150 hover:-translate-y-1"
                        >
                            <div className="space-y-5">
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                        <span>01 · Scanner</span>
                                    </span>
                                    <span className="text-[13px] font-medium text-[#60606c] group-hover:text-[#070709] dark:text-slate-400">
                                        Scan →
                                    </span>
                                </div>

                                <div>
                                    <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                        High Probability Scanner
                                    </h3>
                                    <p className="mt-2 text-[15px] leading-[1.49] text-[#60606c] dark:text-slate-400">
                                        Rank intraday NSE setups 0–100 with transparent five-factor
                                        attribution and instant chart inspection.
                                    </p>
                                </div>

                                <div className="space-y-2 rounded-[12px] bg-[#f5f5f5] p-3 dark:bg-[#121722]">
                                    {[
                                        { sym: "HDFCBANK", tag: "Breakout · 2.3x", score: 91, bull: true },
                                        { sym: "RELIANCE", tag: "Long Buildup", score: 87, bull: true },
                                        { sym: "INFY", tag: "Short Buildup", score: 84, bull: false },
                                    ].map((row) => (
                                        <div
                                            key={row.sym}
                                            className="flex items-center justify-between rounded-[10px] bg-white px-3 py-2 dark:bg-[#0d1118]"
                                        >
                                            <div>
                                                <div className="text-xs font-semibold text-[#070709] dark:text-white">
                                                    {row.sym}
                                                </div>
                                                <div className="text-[11px] text-[#8b8b8b]">
                                                    {row.tag}
                                                </div>
                                            </div>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                                                    row.bull
                                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                }`}
                                            >
                                                {row.score}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-2">
                                {["0–100 Score", "RS vs Nifty", "Watchlist"].map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 py-1 text-[11px] font-medium text-[#60606c] dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </Link>

                        {/* Workspace 2: Quant Pulse Heatmap */}
                        <Link
                            href="/heatmap"
                            className="letters-card group flex flex-col justify-between p-8 transition-transform duration-150 hover:-translate-y-1"
                        >
                            <div className="space-y-5">
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                        <span>02 · Treemap</span>
                                    </span>
                                    <span className="text-[13px] font-medium text-[#60606c] group-hover:text-[#070709] dark:text-slate-400">
                                        Explore →
                                    </span>
                                </div>

                                <div>
                                    <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                        Quant Pulse Heatmap
                                    </h3>
                                    <p className="mt-2 text-[15px] leading-[1.49] text-[#60606c] dark:text-slate-400">
                                        Squarified market treemap with sector zoom, RVOL intensity
                                        coloring, and live breadth across {NSE_FLOW_UNIVERSE.length} stocks.
                                    </p>
                                </div>

                                <div className="grid h-40 grid-cols-12 grid-rows-6 gap-1.5 rounded-[12px] bg-[#f5f5f5] p-2 dark:bg-[#121722]">
                                    <div className="col-span-5 row-span-4 flex flex-col justify-between rounded-[8px] bg-emerald-600 p-2.5 text-white">
                                        <span className="text-[9.5px] font-semibold uppercase tracking-wider opacity-85">
                                            OIL &amp; GAS
                                        </span>
                                        <div>
                                            <div className="text-xs font-bold">RELIANCE</div>
                                            <div className="font-mono text-[11px]">+2.41%</div>
                                        </div>
                                    </div>
                                    <div className="col-span-4 row-span-3 flex flex-col justify-between rounded-[8px] bg-emerald-700 p-2.5 text-white">
                                        <span className="text-[9.5px] font-semibold opacity-80">BANK</span>
                                        <div>
                                            <div className="text-xs font-bold">HDFCBANK</div>
                                            <div className="font-mono text-[11px]">+1.68%</div>
                                        </div>
                                    </div>
                                    <div className="col-span-3 row-span-3 flex flex-col justify-between rounded-[8px] bg-rose-600 p-2 text-white">
                                        <span className="text-[9.5px] font-semibold opacity-85">IT</span>
                                        <div>
                                            <div className="text-xs font-bold">TCS</div>
                                            <div className="font-mono text-[11px]">-1.35%</div>
                                        </div>
                                    </div>
                                    <div className="col-span-4 row-span-3 flex items-center justify-between rounded-[8px] bg-emerald-500 px-2.5 text-white">
                                        <span className="text-[11px] font-bold">ICICIBANK</span>
                                        <span className="font-mono text-[11px]">+1.92%</span>
                                    </div>
                                    <div className="col-span-3 row-span-3 flex items-center justify-between rounded-[8px] bg-[#60606c] px-2 text-white">
                                        <span className="text-[11px] font-bold">INFY</span>
                                        <span className="font-mono text-[11px]">+0.14%</span>
                                    </div>
                                    <div className="col-span-5 row-span-2 flex items-center justify-between rounded-[8px] bg-rose-700 px-2.5 text-white">
                                        <span className="text-[11px] font-bold">BHARTIARTL</span>
                                        <span className="font-mono text-[11px]">-0.94%</span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-2">
                                {["Turnover Sizing", "RVOL Mode", "Sector Zoom"].map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 py-1 text-[11px] font-medium text-[#60606c] dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </Link>

                        {/* Workspace 3: Institutional Money Flow */}
                        <Link
                            href="/money-flow"
                            className="letters-card group flex flex-col justify-between p-8 transition-transform duration-150 hover:-translate-y-1"
                        >
                            <div className="space-y-5">
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                        <span>03 · Capital Flow</span>
                                    </span>
                                    <span className="text-[13px] font-medium text-[#60606c] group-hover:text-[#070709] dark:text-slate-400">
                                        Explore →
                                    </span>
                                </div>

                                <div>
                                    <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                        Institutional Money Flow
                                    </h3>
                                    <p className="mt-2 text-[15px] leading-[1.49] text-[#60606c] dark:text-slate-400">
                                        Stream intraday turnover across 23 sectors into top inflow
                                        and outflow equities with surge velocity detection.
                                    </p>
                                </div>

                                <div className="relative flex h-40 items-center justify-between gap-2 overflow-hidden rounded-[12px] bg-[#f5f5f5] px-4 py-3 dark:bg-[#121722]">
                                    <div className="z-10 shrink-0 space-y-2 text-[11px] font-semibold text-[#070709] dark:text-slate-200">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-10 rounded-full bg-emerald-600" />
                                            <span>BANK</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-7 rounded-full bg-[#2597d0]" />
                                            <span>PHARMA</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-6 rounded-full bg-amber-500" />
                                            <span>DEFENCE</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-9 rounded-full bg-rose-600" />
                                            <span>IT</span>
                                        </div>
                                    </div>

                                    <svg
                                        viewBox="0 0 240 120"
                                        className="h-full min-w-[70px] flex-1 max-w-[150px] opacity-90"
                                        aria-hidden="true"
                                    >
                                        <path d="M10 24 C70 24, 65 44, 120 44" stroke="#059669" strokeWidth="11" strokeOpacity="0.28" fill="none" />
                                        <path d="M10 52 C70 52, 65 54, 120 54" stroke="#2597d0" strokeWidth="8" strokeOpacity="0.3" fill="none" />
                                        <path d="M10 78 C70 78, 65 62, 120 62" stroke="#d97706" strokeWidth="6" strokeOpacity="0.28" fill="none" />
                                        <path d="M10 100 C70 100, 65 92, 120 92" stroke="#dc2626" strokeWidth="9" strokeOpacity="0.28" fill="none" />
                                        <rect x="118" y="28" width="6" height="44" rx="3" fill="#059669" />
                                        <rect x="118" y="80" width="6" height="26" rx="3" fill="#dc2626" />
                                        <path d="M124 42 C175 42, 175 26, 230 26" stroke="#059669" strokeWidth="7" strokeOpacity="0.3" fill="none" />
                                        <path d="M124 58 C175 58, 175 54, 230 54" stroke="#2597d0" strokeWidth="5" strokeOpacity="0.3" fill="none" />
                                        <path d="M124 92 C175 92, 175 96, 230 96" stroke="#dc2626" strokeWidth="7" strokeOpacity="0.3" fill="none" />
                                    </svg>

                                    <div className="z-10 space-y-2 text-right font-mono text-[11px] font-semibold">
                                        <div className="text-emerald-700 dark:text-emerald-400">HDFCBANK</div>
                                        <div className="text-[#2597d0]">SUNPHARMA</div>
                                        <div className="text-rose-600 dark:text-rose-400">INFY</div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-2">
                                {["60fps Sankey", "Surge Alerts", "₹ Cr Delta"].map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-full border border-[#e5e5ed] bg-[#f5f5f5] px-3 py-1 text-[11px] font-medium text-[#60606c] dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </Link>
                    </div>
                </div>
            </section>

            {/* 5. Cloud Gray Section: 23 NSE Sectors Quick-Jump */}
            <section className="bg-[#f5f5f5] px-4 py-20 sm:px-6 sm:py-24 dark:bg-[#0b0e14]">
                <div className="mx-auto max-w-[1200px]">
                    <div className="mx-auto mb-12 max-w-2xl text-center">
                        <h2 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[44px] dark:text-white">
                            Jump straight into{" "}
                            <span className="text-[#2597d0]">{summary.sectors.length}</span> NSE sectors
                        </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {summary.sectors.map((sec) => {
                            const positive = sec.avgPct >= 0;
                            return (
                                <Link
                                    key={sec.id}
                                    href={`/heatmap?sector=${encodeURIComponent(sec.id)}`}
                                    className="letters-card group flex flex-col justify-between p-4 transition-transform duration-150 hover:-translate-y-0.5"
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="truncate text-[13px] font-semibold text-[#070709] dark:text-white">
                                            {sec.name}
                                        </span>
                                        <span className="font-mono text-[11px] text-[#8b8b8b]">
                                            {sec.count}
                                        </span>
                                    </div>
                                    <div
                                        className={`mt-2.5 font-mono text-[14px] font-semibold tabular-nums ${
                                            positive
                                                ? "text-emerald-700 dark:text-emerald-400"
                                                : "text-rose-600 dark:text-rose-400"
                                        }`}
                                    >
                                        {positive ? "+" : ""}
                                        {sec.avgPct.toFixed(2)}%
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* 6. Paper White Closing Section: Methodology & Primary CTA */}
            <section className="bg-white px-4 py-20 sm:px-6 sm:py-24 dark:bg-[#07090d]">
                <div className="mx-auto max-w-[1200px] text-center">
                    <h2 className="font-display mx-auto max-w-2xl text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-[#070709] sm:text-[44px] dark:text-white">
                        Built for calm, disciplined market sessions
                    </h2>

                    <div className="mt-12 grid grid-cols-1 gap-6 text-left md:grid-cols-3">
                        {[
                            {
                                label: "Live Feed",
                                title: "Zero-lag Yahoo WebSocket",
                                desc: "Every price, RVOL multiple, and sector delta updates in real time without manual reloads or stale snapshots.",
                            },
                            {
                                label: "Transparent Math",
                                title: "Explainable 0–100 scoring",
                                desc: "Inspect the exact RS, Volume, OI Buildup, Price Structure, and Sector weights behind every candidate.",
                            },
                            {
                                label: "Focused Design",
                                title: "Signal over visual noise",
                                desc: "Monochrome workspace surfaces keep attention on price action, capital rotation, and high-probability setups.",
                            },
                        ].map((pillar) => (
                            <div key={pillar.title} className="letters-card p-8">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-3 py-1 text-[11px] font-medium text-[#070709] dark:border-[#323d52] dark:bg-[#141a26] dark:text-slate-200">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                    <span>{pillar.label}</span>
                                </span>
                                <h3 className="font-display mt-4 text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                    {pillar.title}
                                </h3>
                                <p className="mt-2 text-[15px] leading-[1.49] text-[#60606c] dark:text-slate-400">
                                    {pillar.desc}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/desk"
                            className="letters-pill-cta px-7 py-3.5 text-[15px]"
                        >
                            Open Pro Desk
                        </Link>
                        <Link
                            href="/heatmap"
                            className="letters-pill-ghost px-7 py-3.5 text-[15px]"
                        >
                            View Market Heatmap
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}
