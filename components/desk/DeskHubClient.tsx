"use client";

import Link from "next/link";
import React, { useMemo } from "react";
import CustomLookupBar from "@/components/CustomLookupBar";
import DeskEmptyState from "@/components/desk/DeskEmptyState";
import DeskFeedHeader from "@/components/desk/DeskFeedHeader";
import DeskSkeleton from "@/components/desk/DeskSkeleton";
import { formatInr } from "@/components/scanner/scannerStyles";
import { DESK_MODULES } from "@/lib/deskModules";
import {
    buildLiveMarketPulse,
    buildLiveSectorScope,
    computeLiveIndexMovers,
} from "@/lib/tradingDeskLive";
import { useLiveNseFeed } from "@/lib/useLiveNseFeed";

function tradingViewUrl(symbol: string): string {
    return `https://in.tradingview.com/chart/?symbol=NSE:${encodeURIComponent(symbol)}`;
}

export default function DeskHubClient() {
    const feed = useLiveNseFeed();

    const movers = useMemo(
        () => computeLiveIndexMovers(feed.quotes, feed.nifty?.price),
        [feed.quotes, feed.nifty?.price]
    );

    const topPulse = useMemo(
        () => buildLiveMarketPulse(feed.quotes).slice(0, 6),
        [feed.quotes]
    );

    const topSectors = useMemo(
        () => buildLiveSectorScope(feed.quotes).slice(0, 6),
        [feed.quotes]
    );

    const breadth = useMemo(() => {
        let advancers = 0;
        let decliners = 0;
        let highRFactor = 0;

        for (const q of feed.quotes) {
            if (q.price <= 0) continue;
            if (q.changePercent >= 0) advancers += 1;
            else decliners += 1;
            const rvol = Math.min(5, Math.max(0.3, q.dayVolume / Math.max(1, q.avgVolume20d)));
            const approxRf = 0.35 + rvol * 0.62 + Math.abs(q.changePercent) * 0.36;
            if (approxRf >= 2.0) highRFactor += 1;
        }

        const total = Math.max(1, advancers + decliners);
        return {
            advancers,
            decliners,
            total: advancers + decliners,
            advPct: Math.round((advancers / total) * 100),
            highRFactor,
        };
    }, [feed.quotes]);

    const maxPositivePts = Math.max(
        1,
        ...movers.positive.map((m) => Math.abs(m.niftyPointsContrib))
    );
    const maxNegativePts = Math.max(
        1,
        ...movers.negative.map((m) => Math.abs(m.niftyPointsContrib))
    );
    const maxSectorRf = Math.max(
        2,
        ...topSectors.map((s) => s.avgRFactor)
    );

    return (
        <div className="space-y-5">
            <DeskFeedHeader
                eyebrow="TradeFinder Pro Desk"
                title="NSE Live Command Hub"
                subtitle="Real-time Nifty 50 Index Movers, R-Factor momentum leaders, sector flow & 6 institutional option/equity modules powered by live NSE WebSocket & Yahoo Finance."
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
                    description="Check your network connection and retry to stream live Nifty 50 index movers and NSE breadth."
                    onReset={() => void feed.refresh()}
                />
            ) : (
                <>
                    <CustomLookupBar
                        customSymbols={feed.customSymbols}
                        onAdd={feed.addCustomSymbol}
                        onRemove={feed.removeCustomSymbol}
                    />

                    {/* Top KPI & Market Breadth Strip */}
                    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                Nifty 50 Spot
                            </div>
                            <div className="mt-1.5 flex items-baseline gap-2">
                                <span className="font-mono text-2xl font-black text-slate-950 dark:text-white">
                                    {feed.nifty ? formatInr(feed.nifty.price).replace("₹", "") : "—"}
                                </span>
                                {feed.nifty && (
                                    <span
                                        className={`font-mono text-xs font-extrabold ${
                                            feed.nifty.changePercent >= 0
                                                ? "text-emerald-600 dark:text-emerald-400"
                                                : "text-rose-600 dark:text-rose-400"
                                        }`}
                                    >
                                        {feed.nifty.changePercent >= 0 ? "+" : ""}
                                        {feed.nifty.changePercent.toFixed(2)}%
                                    </span>
                                )}
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                {feed.nifty
                                    ? `${feed.nifty.change >= 0 ? "+" : ""}${feed.nifty.change.toFixed(2)} pts vs prev close`
                                    : "Waiting for index snapshot"}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                Top-20 Index Contribution
                            </div>
                            <div
                                className={`mt-1.5 font-mono text-2xl font-black ${
                                    movers.netPoints >= 0
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {movers.netPoints >= 0 ? "+" : ""}
                                {movers.netPoints.toFixed(1)} pts
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                Weighted Nifty impact from live heavyweights
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="flex items-center justify-between text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                <span>NSE Breadth ({breadth.total})</span>
                                <span className="font-mono text-slate-600 dark:text-slate-300">
                                    {breadth.advPct}% Bullish
                                </span>
                            </div>
                            <div className="mt-1.5 flex items-baseline gap-3 font-mono text-xl font-black">
                                <span className="text-emerald-600 dark:text-emerald-400">
                                    {breadth.advancers} Adv
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">/</span>
                                <span className="text-rose-600 dark:text-rose-400">
                                    {breadth.decliners} Dec
                                </span>
                            </div>
                            <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-rose-500/30">
                                <div
                                    className="h-full bg-emerald-500 transition-all duration-300"
                                    style={{ width: `${breadth.advPct}%` }}
                                />
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                High R-Factor Movers
                            </div>
                            <div className="mt-1.5 font-mono text-2xl font-black text-amber-600 dark:text-amber-400">
                                {breadth.highRFactor}
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                NSE F&amp;O stocks firing with R.Factor ≥ 2.00
                            </div>
                        </div>
                    </section>

                    {/* Index Mover Dual Column Widget */}
                    <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Index Mover · Nifty 50 Heavyweights
                                </div>
                                <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                    See Which Stocks Are Moving Nifty Right Now
                                </h2>
                            </div>
                            <Link
                                href="/desk/market-pulse"
                                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700 dark:border-[#263147] dark:bg-[#131823] dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
                            >
                                Open Market Pulse →
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {/* Positive Contributors */}
                            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-3.5 dark:border-emerald-500/20 dark:bg-emerald-950/15">
                                <div className="mb-2.5 flex items-center justify-between">
                                    <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                                        ▲ Positive Index Drivers
                                    </span>
                                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                        Wt% · LTP · Pts
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {movers.positive.length === 0 ? (
                                        <p className="py-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                                            No heavyweight positive contributors right now.
                                        </p>
                                    ) : (
                                        movers.positive.map((m) => {
                                            const barPct = Math.max(
                                                8,
                                                Math.round(
                                                    (Math.abs(m.niftyPointsContrib) /
                                                        maxPositivePts) *
                                                        100
                                                )
                                            );
                                            return (
                                                <div
                                                    key={m.symbol}
                                                    className="rounded-lg border border-slate-200/70 bg-white/90 px-3 py-2 dark:border-[#222b3c] dark:bg-[#0d1118]"
                                                >
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-extrabold text-slate-900 dark:text-white">
                                                                {m.symbol}
                                                            </span>
                                                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-[#171f2e] dark:text-slate-400">
                                                                {m.indexWeightPct.toFixed(1)}%
                                                            </span>
                                                            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                                                RF {m.rFactor.toFixed(2)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2.5 font-mono">
                                                            <span className="text-slate-600 dark:text-slate-300">
                                                                {formatInr(m.ltp)}
                                                            </span>
                                                            <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                                                                +{m.niftyPointsContrib.toFixed(2)} pts
                                                            </span>
                                                            <a
                                                                href={tradingViewUrl(m.symbol)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title={`Open ${m.symbol} chart`}
                                                                className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                                                            >
                                                                ↗
                                                            </a>
                                                        </div>
                                                    </div>
                                                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#171f2e]">
                                                        <div
                                                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                                            style={{ width: `${barPct}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Negative Contributors */}
                            <div className="rounded-xl border border-rose-200/80 bg-rose-50/35 p-3.5 dark:border-rose-500/20 dark:bg-rose-950/15">
                                <div className="mb-2.5 flex items-center justify-between">
                                    <span className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
                                        ▼ Index Draggers
                                    </span>
                                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                        Wt% · LTP · Pts
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {movers.negative.length === 0 ? (
                                        <p className="py-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                                            No heavyweight index draggers right now.
                                        </p>
                                    ) : (
                                        movers.negative.map((m) => {
                                            const barPct = Math.max(
                                                8,
                                                Math.round(
                                                    (Math.abs(m.niftyPointsContrib) /
                                                        maxNegativePts) *
                                                        100
                                                )
                                            );
                                            return (
                                                <div
                                                    key={m.symbol}
                                                    className="rounded-lg border border-slate-200/70 bg-white/90 px-3 py-2 dark:border-[#222b3c] dark:bg-[#0d1118]"
                                                >
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-extrabold text-slate-900 dark:text-white">
                                                                {m.symbol}
                                                            </span>
                                                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-[#171f2e] dark:text-slate-400">
                                                                {m.indexWeightPct.toFixed(1)}%
                                                            </span>
                                                            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                                                RF {m.rFactor.toFixed(2)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2.5 font-mono">
                                                            <span className="text-slate-600 dark:text-slate-300">
                                                                {formatInr(m.ltp)}
                                                            </span>
                                                            <span className="font-extrabold text-rose-600 dark:text-rose-400">
                                                                {m.niftyPointsContrib.toFixed(2)} pts
                                                            </span>
                                                            <a
                                                                href={tradingViewUrl(m.symbol)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title={`Open ${m.symbol} chart`}
                                                                className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                                                            >
                                                                ↗
                                                            </a>
                                                        </div>
                                                    </div>
                                                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#171f2e]">
                                                        <div
                                                            className="h-full rounded-full bg-rose-500 transition-all duration-300"
                                                            style={{ width: `${barPct}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Live Top R-Factor Leaders & Top Sector Momentum */}
                    <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <div>
                                    <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                        Market Pulse Snapshot
                                    </div>
                                    <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                        Top Live R-Factor Leaders
                                    </h2>
                                </div>
                                <Link
                                    href="/desk/market-pulse"
                                    className="text-xs font-extrabold text-emerald-700 hover:underline dark:text-emerald-400"
                                >
                                    View All →
                                </Link>
                            </div>
                            <div className="space-y-2">
                                {topPulse.map((item) => (
                                    <div
                                        key={item.symbol}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-[#1e2636] dark:bg-[#121722]"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                                                    {item.symbol}
                                                </span>
                                                <span
                                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                                        item.bias === "Bullish"
                                                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                    }`}
                                                >
                                                    {item.activityTag}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                {item.sectorName} · {item.oiBuildup}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-3 font-mono">
                                            <div className="text-right">
                                                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                                    {formatInr(item.ltp)}
                                                </div>
                                                <div
                                                    className={`text-[11px] font-extrabold ${
                                                        item.changePercent >= 0
                                                            ? "text-emerald-600 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.changePercent >= 0 ? "+" : ""}
                                                    {item.changePercent.toFixed(2)}%
                                                </div>
                                            </div>
                                            <span className="rounded-lg bg-amber-500/15 px-2 py-1 text-xs font-black text-amber-700 dark:text-amber-300">
                                                {item.rFactor.toFixed(2)}
                                            </span>
                                            <a
                                                href={tradingViewUrl(item.symbol)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                                            >
                                                ↗
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <div>
                                    <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                        Sector Scope Snapshot
                                    </div>
                                    <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                                        Leading Sectors by Avg R-Factor
                                    </h2>
                                </div>
                                <Link
                                    href="/desk/sector-scope"
                                    className="text-xs font-extrabold text-emerald-700 hover:underline dark:text-emerald-400"
                                >
                                    Expand Sectors →
                                </Link>
                            </div>
                            <div className="space-y-2.5">
                                {topSectors.map((sec) => {
                                    const widthPct = Math.max(
                                        10,
                                        Math.round((sec.avgRFactor / maxSectorRf) * 100)
                                    );
                                    return (
                                        <div
                                            key={sec.sectorId}
                                            className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-[#1e2636] dark:bg-[#121722]"
                                        >
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-extrabold text-slate-950 dark:text-white">
                                                        {sec.sectorName}
                                                    </span>
                                                    <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                                        {sec.advancers}↑ / {sec.decliners}↓
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2.5 font-mono">
                                                    <span
                                                        className={`font-extrabold ${
                                                            sec.avgChangePct >= 0
                                                                ? "text-emerald-600 dark:text-emerald-400"
                                                                : "text-rose-600 dark:text-rose-400"
                                                        }`}
                                                    >
                                                        {sec.avgChangePct >= 0 ? "+" : ""}
                                                        {sec.avgChangePct.toFixed(2)}%
                                                    </span>
                                                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-black text-amber-700 dark:text-amber-300">
                                                        RF {sec.avgRFactor.toFixed(2)}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#1c2434]">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${
                                                        sec.bias === "Bullish"
                                                            ? "bg-emerald-500"
                                                            : "bg-rose-500"
                                                    }`}
                                                    style={{ width: `${widthPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                </>
            )}

            {/* 6 TradeFinder Module Launchers */}
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                        All 6 Pro Desk Modules
                    </h2>
                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {DESK_MODULES.length} Live Workbenches
                    </span>
                </div>
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                    {DESK_MODULES.map((mod) => (
                        <Link
                            key={mod.slug}
                            href={mod.href}
                            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-[#222b3c] dark:bg-[#0d1118] dark:hover:border-emerald-500/40"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-600 dark:border-[#273145] dark:bg-[#131823] dark:text-slate-300">
                                        {mod.badge}
                                    </span>
                                    <span className="text-xs font-extrabold text-emerald-600 opacity-75 transition-opacity group-hover:opacity-100 dark:text-emerald-400">
                                        Launch →
                                    </span>
                                </div>
                                <h3 className="font-display mt-3 text-base font-extrabold text-slate-950 dark:text-white">
                                    {mod.title}
                                </h3>
                                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {mod.subtitle}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
}
