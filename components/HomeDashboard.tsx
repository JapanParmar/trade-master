"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import TerminalLoader from "@/components/TerminalLoader";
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

export default function HomeDashboard() {
    const [quotes, setQuotes] = useState<YahooQuoteSnapshot[]>([]);
    const [feedState, setFeedState] = useState<"loading" | "live" | "fallback">("loading");
    const [fetchedAt, setFetchedAt] = useState<string>("");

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
        loadPulse();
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

        // Empty state while loading or offline (no static fallback data)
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

    return (
        <main className="quant-grid-bg flex-1">
            <div className="mx-auto max-w-[1440px] space-y-6 px-3 py-5 sm:space-y-10 sm:px-6 sm:py-8 lg:py-12">
                {/* Hero Command Grid */}
                <section className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-12 lg:items-stretch">
                    {/* Left Column: Editorial Quant Thesis & Primary Actions */}
                    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-sm backdrop-blur-sm sm:rounded-3xl sm:p-10 lg:col-span-7 dark:border-[#222b3c] dark:bg-[#0d1118]/95">
                        <div className="space-y-4 sm:space-y-6">
                            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 sm:px-3.5 sm:py-1.5 sm:text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span>Live NSE Terminal · {NSE_FLOW_UNIVERSE.length} Equities · 23 Sectors</span>
                            </div>

                            <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[54px] dark:text-white">
                                Read Market Breadth &amp;{" "}
                                <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent dark:from-emerald-400 dark:to-cyan-300">
                                    Institutional Flow
                                </span>{" "}
                                in Real Time.
                            </h1>

                            <p className="max-w-2xl text-sm font-semibold leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                                Trade Master turns live Yahoo Finance WebSocket equity ticks into two
                                purpose-built analytical workspaces: a squarified{" "}
                                <strong className="font-extrabold text-slate-900 dark:text-white">
                                    Quant Pulse Heatmap
                                </strong>{" "}
                                and a particle-driven{" "}
                                <strong className="font-extrabold text-slate-900 dark:text-white">
                                    Sector-to-Stock Money Flow
                                </strong>{" "}
                                engine.
                            </p>
                        </div>

                        <div className="mt-6 space-y-5 sm:mt-8 sm:space-y-6">
                            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                                <Link
                                    href="/desk"
                                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-slate-950 px-6 py-3.5 text-sm font-extrabold tracking-tight text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-slate-800 sm:w-auto dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                                >
                                    <span>Pro Desk (6 Modules)</span>
                                    <span aria-hidden="true">→</span>
                                </Link>

                                <Link
                                    href="/scanner"
                                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-slate-300 bg-white px-6 py-3.5 text-sm font-extrabold tracking-tight text-slate-900 transition-all hover:-translate-y-0.5 hover:border-slate-900 sm:w-auto dark:border-[#2c364b] dark:bg-[#131924] dark:text-white dark:hover:border-emerald-400"
                                >
                                    <span>High Probability Scanner</span>
                                    <span aria-hidden="true">→</span>
                                </Link>

                                <Link
                                    href="/heatmap"
                                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-slate-300 bg-white px-6 py-3.5 text-sm font-extrabold tracking-tight text-slate-900 transition-all hover:-translate-y-0.5 hover:border-slate-900 sm:w-auto dark:border-[#2c364b] dark:bg-[#131924] dark:text-white dark:hover:border-emerald-400"
                                >
                                    <span>Market Heatmap</span>
                                    <span aria-hidden="true">→</span>
                                </Link>

                                <Link
                                    href="/money-flow"
                                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-slate-300 bg-white px-6 py-3.5 text-sm font-extrabold tracking-tight text-slate-900 transition-all hover:-translate-y-0.5 hover:border-slate-900 sm:w-auto dark:border-[#2c364b] dark:bg-[#131924] dark:text-white dark:hover:border-emerald-400"
                                >
                                    <span>Money Flow</span>
                                    <span aria-hidden="true">→</span>
                                </Link>
                            </div>

                            {/* Key Terminal Specs */}
                            <div className="grid grid-cols-3 gap-2 border-t border-slate-200/80 pt-5 sm:gap-3 sm:pt-6 dark:border-[#1f2737]">
                                <div>
                                    <div className="font-mono text-xl font-extrabold text-slate-950 tabular-nums sm:text-2xl dark:text-white">
                                        {summary.totalCount}
                                    </div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs dark:text-slate-400">
                                        NSE Stocks
                                    </div>
                                </div>
                                <div>
                                    <div className="font-mono text-xl font-extrabold text-slate-950 tabular-nums sm:text-2xl dark:text-white">
                                        23
                                    </div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs dark:text-slate-400">
                                        Sectors
                                    </div>
                                </div>
                                <div>
                                    <div className="font-mono text-xl font-extrabold text-emerald-600 tabular-nums sm:text-2xl dark:text-emerald-400">
                                        60 FPS
                                    </div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs dark:text-slate-400">
                                        Live Flow
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Live Market Telemetry Card */}
                    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-sm backdrop-blur-sm sm:rounded-3xl sm:p-8 lg:col-span-5 dark:border-[#222b3c] dark:bg-[#0d1118]/95">
                        <div className="space-y-5">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                        NSE Breadth Snapshot
                                    </div>
                                    <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
                                        Live Desk Pulse
                                    </h2>
                                </div>
                                {feedState === "loading" ? (
                                    <TerminalLoader variant="inline" title="SYNCING NSE..." />
                                ) : (
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold ${
                                            feedState === "live"
                                                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                                                : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                                        }`}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                feedState === "live"
                                                    ? "bg-emerald-500 animate-pulse"
                                                    : "bg-amber-500"
                                            }`}
                                        />
                                        {feedState === "live"
                                            ? updatedLabel
                                                ? `LIVE · ${updatedLabel}`
                                                : "LIVE SNAPSHOT"
                                            : "FEED OFFLINE"}
                                    </span>
                                )}
                            </div>

                            {/* Advancers vs Decliners Meter */}
                            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-[#1f2838] dark:bg-[#121722]">
                                <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                        {summary.advancers} ADVANCING ({advPct}%)
                                    </span>
                                    <span className="text-rose-600 dark:text-rose-400">
                                        {summary.decliners} DECLINING ({100 - advPct}%)
                                    </span>
                                </div>
                                <div className="flex h-3 w-full overflow-hidden rounded-full bg-rose-500/25">
                                    <div
                                        style={{ width: `${advPct}%` }}
                                        className="h-full bg-emerald-600 transition-all duration-500 dark:bg-emerald-500"
                                    />
                                    <div
                                        style={{ width: `${100 - advPct}%` }}
                                        className="h-full bg-rose-600 transition-all duration-500 dark:bg-rose-500"
                                    />
                                </div>
                            </div>

                            {/* Net Flow KPI Strip */}
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-[#1f2838] dark:bg-[#121722]">
                                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Inflow
                                    </div>
                                    <div className="mt-1 font-mono text-sm font-extrabold text-emerald-700 tabular-nums sm:text-base dark:text-emerald-400">
                                        +₹{inrFmt.format(Math.round(summary.totalInflow))}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-[#1f2838] dark:bg-[#121722]">
                                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Outflow
                                    </div>
                                    <div className="mt-1 font-mono text-sm font-extrabold text-rose-600 tabular-nums sm:text-base dark:text-rose-400">
                                        -₹{inrFmt.format(Math.round(summary.totalOutflow))}
                                    </div>
                                </div>
                                <div className="col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 sm:col-span-1 dark:border-[#1f2838] dark:bg-[#121722]">
                                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Net Bias
                                    </div>
                                    <div
                                        className={`mt-1 font-mono text-sm font-extrabold tabular-nums sm:text-base ${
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

                            {/* Top Movers Mini Lists */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                        ▲ Top Leaders
                                    </div>
                                    <div className="space-y-1.5">
                                        {summary.topGainers.map((item) => (
                                            <div
                                                key={item.symbol}
                                                className="flex items-center justify-between rounded-lg border border-emerald-200/70 bg-emerald-50/60 px-2.5 py-1.5 text-xs dark:border-emerald-500/20 dark:bg-emerald-500/10"
                                            >
                                                <span className="font-extrabold text-slate-900 dark:text-white">
                                                    {item.symbol}
                                                </span>
                                                <span className="font-mono font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                                                    +{item.pct.toFixed(2)}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                        ▼ Pressure
                                    </div>
                                    <div className="space-y-1.5">
                                        {summary.topLosers.map((item) => (
                                            <div
                                                key={item.symbol}
                                                className="flex items-center justify-between rounded-lg border border-rose-200/70 bg-rose-50/60 px-2.5 py-1.5 text-xs dark:border-rose-500/20 dark:bg-rose-500/10"
                                            >
                                                <span className="font-extrabold text-slate-900 dark:text-white">
                                                    {item.symbol}
                                                </span>
                                                <span className="font-mono font-bold text-rose-600 tabular-nums dark:text-rose-300">
                                                    {item.pct.toFixed(2)}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Pro Desk 6-Module Quick Suite */}
                <section className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-sm sm:p-8 dark:border-[#222b3c] dark:bg-[#0d1118]/95">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                                Pro Analytics Suite · 6 Institutional Modules
                            </div>
                            <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
                                Options, Intraday, Sector &amp; Swing Desk
                            </h2>
                        </div>
                        <Link
                            href="/desk"
                            className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                            Open Full Pro Desk →
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                            { href: "/desk/option-clock", title: "Option Clock", tag: "OPTIONS", desc: "Time-sliced Call & Put activity by big players." },
                            { href: "/desk/option-apex", title: "Option Apex", tag: "INTRADAY", desc: "Candle-by-candle Long/Short buildup strip." },
                            { href: "/desk/market-pulse", title: "Market Pulse", tag: "LIVE NSE", desc: "Stocks ranked by institutional position building." },
                            { href: "/desk/insider-strategy", title: "Insider Strategy", tag: "STRUCTURE", desc: "Price + Volume + OI growth setups." },
                            { href: "/desk/sector-scope", title: "Sector Scope", tag: "SECTORS", desc: "Momentum sectors expandable to top stocks." },
                            { href: "/desk/swing-spectrum", title: "Swing Spectrum", tag: "SWING", desc: "20-day barrier breaks & trend transitions." },
                        ].map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 transition-all hover:border-emerald-500/40 hover:bg-white dark:border-[#20293a] dark:bg-[#121722] dark:hover:border-emerald-500/40 dark:hover:bg-[#161d2b]"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-display text-sm font-extrabold text-slate-950 dark:text-white">
                                        {item.title}
                                    </span>
                                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                        {item.tag}
                                    </span>
                                </div>
                                <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                                    {item.desc}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Three Core Workspaces */}
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Workspace 0: High Probability Scanner */}
                    <Link
                        href="/scanner"
                        className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-lg sm:p-8 dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-emerald-500/50"
                    >
                        <div className="space-y-5">
                            <div className="flex items-center justify-between">
                                <span className="rounded-lg bg-emerald-600 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-slate-950">
                                    01 · Confluence Desk
                                </span>
                                <span className="text-sm font-extrabold text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-emerald-400">
                                    Scan →
                                </span>
                            </div>

                            <div>
                                <h3 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                                    High Probability Scanner
                                </h3>
                                <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-600 dark:text-slate-300">
                                    Rank live NSE intraday setups 0–100 across Relative Strength
                                    vs Nifty, Volume Expansion, OI Buildup, Price Structure, and
                                    Sector Strength.
                                </p>
                            </div>

                            {/* Mini Confluence Score Preview */}
                            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1f2838] dark:bg-[#07090d]">
                                {[
                                    { sym: "HDFCBANK", tag: "Breakout · 2.3x", score: 91, bull: true },
                                    { sym: "RELIANCE", tag: "Long Buildup", score: 87, bull: true },
                                    { sym: "INFY", tag: "Short Buildup", score: 84, bull: false },
                                ].map((row) => (
                                    <div
                                        key={row.sym}
                                        className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-[#1e2636] dark:bg-[#111622]"
                                    >
                                        <div>
                                            <div className="text-xs font-extrabold text-slate-950 dark:text-white">
                                                {row.sym}
                                            </div>
                                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                                {row.tag}
                                            </div>
                                        </div>
                                        <span
                                            className={`rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold ${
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

                        <div className="mt-5 flex flex-wrap gap-2">
                            {["0–100 Confluence", "RS vs Nifty", "Why This Score?", "Live WS"].map(
                                (tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300"
                                    >
                                        {tag}
                                    </span>
                                )
                            )}
                        </div>
                    </Link>

                    {/* Workspace 1: Quant Pulse Heatmap */}
                    <Link
                        href="/heatmap"
                        className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-lg sm:p-8 dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-emerald-500/50"
                    >
                        <div className="space-y-5">
                            <div className="flex items-center justify-between">
                                <span className="rounded-lg bg-slate-950 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider text-white dark:bg-emerald-500/15 dark:text-emerald-300">
                                    02 · Treemap Matrix
                                </span>
                                <span className="text-sm font-extrabold text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-emerald-400">
                                    Explore →
                                </span>
                            </div>

                            <div>
                                <h3 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                                    Quant Pulse Market Heatmap
                                </h3>
                                <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-600 dark:text-slate-300">
                                    Custom architectural treemap with live breadth telemetry, sector
                                    drill-down, RVOL intensity coloring, and adaptive dark/light
                                    palettes across all {NSE_FLOW_UNIVERSE.length} live NSE equities.
                                </p>
                            </div>

                            {/* Architectural Mini Treemap Preview */}
                            <div className="grid h-40 grid-cols-12 grid-rows-6 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-2 dark:border-[#1f2838] dark:bg-[#07090d]">
                                <div className="col-span-5 row-span-4 flex flex-col justify-between rounded-lg bg-emerald-600 p-2.5 text-white">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-85">
                                        OIL &amp; GAS
                                    </span>
                                    <div>
                                        <div className="text-sm font-extrabold">RELIANCE</div>
                                        <div className="font-mono text-xs font-bold">+2.41%</div>
                                    </div>
                                </div>
                                <div className="col-span-4 row-span-3 flex flex-col justify-between rounded-lg bg-emerald-700 p-2.5 text-white">
                                    <span className="text-[10px] font-extrabold opacity-80">BANK</span>
                                    <div>
                                        <div className="text-xs font-extrabold">HDFCBANK</div>
                                        <div className="font-mono text-[11px] font-bold">+1.68%</div>
                                    </div>
                                </div>
                                <div className="col-span-3 row-span-3 flex flex-col justify-between rounded-lg bg-rose-600 p-2 text-white">
                                    <span className="text-[10px] font-extrabold opacity-85">IT</span>
                                    <div>
                                        <div className="text-xs font-extrabold">TCS</div>
                                        <div className="font-mono text-[11px] font-bold">-1.35%</div>
                                    </div>
                                </div>
                                <div className="col-span-4 row-span-3 flex items-center justify-between rounded-lg bg-emerald-500 px-2.5 text-slate-950">
                                    <span className="text-xs font-extrabold">ICICIBANK</span>
                                    <span className="font-mono text-xs font-extrabold">+1.92%</span>
                                </div>
                                <div className="col-span-3 row-span-3 flex items-center justify-between rounded-lg bg-slate-700 px-2 text-white">
                                    <span className="text-xs font-extrabold">INFY</span>
                                    <span className="font-mono text-[11px] font-bold">+0.14%</span>
                                </div>
                                <div className="col-span-5 row-span-2 flex items-center justify-between rounded-lg bg-rose-700 px-2.5 text-white">
                                    <span className="text-xs font-extrabold">BHARTIARTL</span>
                                    <span className="font-mono text-xs font-bold">-0.94%</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-2">
                            {["Market Cap Sizing", "RVOL Color Mode", "Sector Zoom", "Ticker Search"].map(
                                (tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300"
                                    >
                                        {tag}
                                    </span>
                                )
                            )}
                        </div>
                    </Link>

                    {/* Workspace 2: Money Flow Sankey */}
                    <Link
                        href="/money-flow"
                        className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-lg sm:p-8 dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-emerald-500/50"
                    >
                        <div className="space-y-5">
                            <div className="flex items-center justify-between">
                                <span className="rounded-lg bg-emerald-600 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-slate-950">
                                    03 · Capital Sankey
                                </span>
                                <span className="text-sm font-extrabold text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-emerald-400">
                                    Explore →
                                </span>
                            </div>

                            <div>
                                <h3 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                                    Institutional Money Flow
                                </h3>
                                <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-600 dark:text-slate-300">
                                    Watch intraday turnover stream between 23 NSE sectors and top
                                    inflow/outflow stocks with surge-glow detection, particle
                                    velocity encoding, and live rupee totals.
                                </p>
                            </div>

                            {/* Stylized Flow Diagram Preview */}
                            <div className="relative flex h-40 items-center justify-between gap-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 sm:px-5 dark:border-[#1f2838] dark:bg-[#07090d]">
                                <div className="z-10 shrink-0 space-y-2 text-[11px] font-extrabold sm:text-xs">
                                    <div className="flex items-center gap-1.5 text-slate-800 sm:gap-2 dark:text-slate-200">
                                        <span className="h-2.5 w-8 rounded-full bg-emerald-600 sm:w-14" />
                                        <span>BANK</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-slate-800 sm:gap-2 dark:text-slate-200">
                                        <span className="h-2.5 w-6 rounded-full bg-emerald-500 sm:w-10" />
                                        <span>PHARMA</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-slate-800 sm:gap-2 dark:text-slate-200">
                                        <span className="h-2.5 w-5 rounded-full bg-amber-500 sm:w-8" />
                                        <span>DEFENCE</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-slate-800 sm:gap-2 dark:text-slate-200">
                                        <span className="h-2.5 w-7 rounded-full bg-rose-600 sm:w-11" />
                                        <span>IT</span>
                                    </div>
                                </div>

                                <svg
                                    viewBox="0 0 240 120"
                                    className="h-full min-w-[70px] flex-1 max-w-[160px] opacity-85"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M10 24 C70 24, 65 44, 120 44"
                                        stroke="#10b981"
                                        strokeWidth="12"
                                        strokeOpacity="0.28"
                                        fill="none"
                                    />
                                    <path
                                        d="M10 52 C70 52, 65 54, 120 54"
                                        stroke="#10b981"
                                        strokeWidth="8"
                                        strokeOpacity="0.25"
                                        fill="none"
                                    />
                                    <path
                                        d="M10 78 C70 78, 65 62, 120 62"
                                        stroke="#f59e0b"
                                        strokeWidth="6"
                                        strokeOpacity="0.32"
                                        fill="none"
                                    />
                                    <path
                                        d="M10 100 C70 100, 65 92, 120 92"
                                        stroke="#f43f5e"
                                        strokeWidth="9"
                                        strokeOpacity="0.28"
                                        fill="none"
                                    />
                                    <rect x="118" y="28" width="6" height="44" rx="3" fill="#10b981" />
                                    <rect x="118" y="80" width="6" height="26" rx="3" fill="#f43f5e" />
                                    <path
                                        d="M124 42 C175 42, 175 26, 230 26"
                                        stroke="#10b981"
                                        strokeWidth="7"
                                        strokeOpacity="0.32"
                                        fill="none"
                                    />
                                    <path
                                        d="M124 58 C175 58, 175 54, 230 54"
                                        stroke="#10b981"
                                        strokeWidth="5"
                                        strokeOpacity="0.25"
                                        fill="none"
                                    />
                                    <path
                                        d="M124 92 C175 92, 175 96, 230 96"
                                        stroke="#f43f5e"
                                        strokeWidth="7"
                                        strokeOpacity="0.32"
                                        fill="none"
                                    />
                                </svg>

                                <div className="z-10 space-y-2 text-right font-mono text-xs font-extrabold">
                                    <div className="text-emerald-700 dark:text-emerald-400">HDFCBANK</div>
                                    <div className="text-emerald-700 dark:text-emerald-400">RELIANCE</div>
                                    <div className="text-rose-600 dark:text-rose-400">INFY</div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-2">
                            {["Yahoo WS Tick Stream", "Surge Alerts", "60fps Particles", "₹ Cr Telemetry"].map(
                                (tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-[#242e42] dark:bg-[#141a26] dark:text-slate-300"
                                    >
                                        {tag}
                                    </span>
                                )
                            )}
                        </div>
                    </Link>
                </section>

                {/* Sector Quick-Jump Grid */}
                <section className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-sm sm:p-8 dark:border-[#222b3c] dark:bg-[#0d1118]/95">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                Sector Radar
                            </div>
                            <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
                                Jump Straight Into Any NSE Sector
                            </h2>
                        </div>
                        <Link
                            href="/heatmap"
                            className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                            View Full Matrix →
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {summary.sectors.map((sec) => {
                            const positive = sec.avgPct >= 0;
                            return (
                                <Link
                                    key={sec.id}
                                    href={`/heatmap?sector=${encodeURIComponent(sec.id)}`}
                                    className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 transition-all hover:border-slate-400 hover:bg-white dark:border-[#20293a] dark:bg-[#121722] dark:hover:border-emerald-500/40 dark:hover:bg-[#161d2b]"
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                                            {sec.name}
                                        </span>
                                        <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                            {sec.count}
                                        </span>
                                    </div>
                                    <div
                                        className={`mt-2 font-mono text-sm font-extrabold tabular-nums ${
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
                </section>
            </div>
        </main>
    );
}
