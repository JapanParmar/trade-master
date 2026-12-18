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
        <div className="space-y-6">
            <DeskFeedHeader
                eyebrow="Trade Master Pro Desk"
                title="Pro Desk Command Hub"
                subtitle="Live Nifty 50 index contribution, R-Factor momentum leaders, sector rotation, and six focused analytical workbenches streamed directly from Yahoo Finance."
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
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="letters-card p-5">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                Nifty 50 Spot
                            </div>
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className="font-mono text-2xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                    {feed.nifty ? formatInr(feed.nifty.price).replace("₹", "") : "—"}
                                </span>
                                {feed.nifty && (
                                    <span
                                        className={`font-mono text-xs font-semibold ${
                                            feed.nifty.changePercent >= 0
                                                ? "text-emerald-700 dark:text-emerald-400"
                                                : "text-rose-600 dark:text-rose-400"
                                        }`}
                                    >
                                        {feed.nifty.changePercent >= 0 ? "+" : ""}
                                        {feed.nifty.changePercent.toFixed(2)}%
                                    </span>
                                )}
                            </div>
                            <div className="mt-1.5 text-xs text-[#60606c] dark:text-slate-400">
                                {feed.nifty
                                    ? `${feed.nifty.change >= 0 ? "+" : ""}${feed.nifty.change.toFixed(2)} pts vs prev close`
                                    : "Waiting for index snapshot"}
                            </div>
                        </div>

                        <div className="letters-card p-5">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                Top-20 Index Contribution
                            </div>
                            <div
                                className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
                                    movers.netPoints >= 0
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {movers.netPoints >= 0 ? "+" : ""}
                                {movers.netPoints.toFixed(1)} pts
                            </div>
                            <div className="mt-1.5 text-xs text-[#60606c] dark:text-slate-400">
                                Weighted Nifty impact from live heavyweights
                            </div>
                        </div>

                        <div className="letters-card p-5">
                            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                <span>NSE Breadth ({breadth.total})</span>
                                <span className="font-mono text-[#070709] dark:text-slate-300">
                                    {breadth.advPct}% Bullish
                                </span>
                            </div>
                            <div className="mt-2 flex items-baseline gap-3 font-mono text-xl font-semibold">
                                <span className="text-emerald-700 dark:text-emerald-400">
                                    {breadth.advancers} Adv
                                </span>
                                <span className="text-[#bebecc] dark:text-slate-700">/</span>
                                <span className="text-rose-600 dark:text-rose-400">
                                    {breadth.decliners} Dec
                                </span>
                            </div>
                            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-rose-500/20">
                                <div
                                    className="h-full bg-emerald-600 transition-all duration-300"
                                    style={{ width: `${breadth.advPct}%` }}
                                />
                            </div>
                        </div>

                        <div className="letters-card p-5">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                High R-Factor Movers
                            </div>
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className="font-mono text-2xl font-semibold text-[#070709] tabular-nums dark:text-white">
                                    {breadth.highRFactor}
                                </span>
                                <span className="rounded-full bg-[#d7e6f5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#070709] dark:bg-[#2597d0]/20 dark:text-sky-300">
                                    RF ≥ 2.0
                                </span>
                            </div>
                            <div className="mt-1.5 text-xs text-[#60606c] dark:text-slate-400">
                                NSE equities showing elevated relative activity
                            </div>
                        </div>
                    </section>

                    {/* Index Mover Dual Column Widget */}
                    <section className="letters-card p-6 sm:p-8">
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                    Index Mover · Nifty 50 Heavyweights
                                </div>
                                <h2 className="font-display mt-0.5 text-[22px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                    Equities driving the Nifty index right now
                                </h2>
                            </div>
                            <Link
                                href="/desk/market-pulse"
                                className="letters-pill-ghost border-[#bebecc] px-4 py-2 text-xs text-[#070709] dark:border-[#2c364b] dark:text-slate-200"
                            >
                                Open Market Pulse →
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                            {/* Positive Contributors */}
                            <div className="rounded-[14px] bg-[#f5f5f5] p-4 dark:bg-[#121722]">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                        ▲ Positive Index Drivers
                                    </span>
                                    <span className="font-mono text-[11px] text-[#8b8b8b]">
                                        Wt% · LTP · Pts
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {movers.positive.length === 0 ? (
                                        <p className="py-5 text-center text-xs text-[#8b8b8b]">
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
                                                    className="rounded-[12px] border border-[#e5e5ed] bg-white px-3.5 py-2.5 dark:border-[#222b3c] dark:bg-[#0d1118]"
                                                >
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold text-[#070709] dark:text-white">
                                                                {m.symbol}
                                                            </span>
                                                            <span className="rounded-full bg-[#f5f5f5] px-2 py-0.5 font-mono text-[10px] font-medium text-[#60606c] dark:bg-[#171f2e] dark:text-slate-400">
                                                                {m.indexWeightPct.toFixed(1)}%
                                                            </span>
                                                            <span className="rounded-full bg-[#d7e6f5]/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#070709] dark:bg-[#2597d0]/15 dark:text-sky-300">
                                                                RF {m.rFactor.toFixed(2)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2.5 font-mono">
                                                            <span className="text-[#60606c] dark:text-slate-300">
                                                                {formatInr(m.ltp)}
                                                            </span>
                                                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                                                +{m.niftyPointsContrib.toFixed(2)} pts
                                                            </span>
                                                            <a
                                                                href={tradingViewUrl(m.symbol)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title={`Open ${m.symbol} chart`}
                                                                className="text-[#2597d0] hover:opacity-75"
                                                            >
                                                                ↗
                                                            </a>
                                                        </div>
                                                    </div>
                                                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f5f5f5] dark:bg-[#171f2e]">
                                                        <div
                                                            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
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
                            <div className="rounded-[14px] bg-[#f5f5f5] p-4 dark:bg-[#121722]">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                                        ▼ Index Draggers
                                    </span>
                                    <span className="font-mono text-[11px] text-[#8b8b8b]">
                                        Wt% · LTP · Pts
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {movers.negative.length === 0 ? (
                                        <p className="py-5 text-center text-xs text-[#8b8b8b]">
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
                                                    className="rounded-[12px] border border-[#e5e5ed] bg-white px-3.5 py-2.5 dark:border-[#222b3c] dark:bg-[#0d1118]"
                                                >
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold text-[#070709] dark:text-white">
                                                                {m.symbol}
                                                            </span>
                                                            <span className="rounded-full bg-[#f5f5f5] px-2 py-0.5 font-mono text-[10px] font-medium text-[#60606c] dark:bg-[#171f2e] dark:text-slate-400">
                                                                {m.indexWeightPct.toFixed(1)}%
                                                            </span>
                                                            <span className="rounded-full bg-[#d7e6f5]/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#070709] dark:bg-[#2597d0]/15 dark:text-sky-300">
                                                                RF {m.rFactor.toFixed(2)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2.5 font-mono">
                                                            <span className="text-[#60606c] dark:text-slate-300">
                                                                {formatInr(m.ltp)}
                                                            </span>
                                                            <span className="font-semibold text-rose-600 dark:text-rose-400">
                                                                {m.niftyPointsContrib.toFixed(2)} pts
                                                            </span>
                                                            <a
                                                                href={tradingViewUrl(m.symbol)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                title={`Open ${m.symbol} chart`}
                                                                className="text-[#2597d0] hover:opacity-75"
                                                            >
                                                                ↗
                                                            </a>
                                                        </div>
                                                    </div>
                                                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f5f5f5] dark:bg-[#171f2e]">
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
                    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        <div className="letters-card p-6 sm:p-7">
                            <div className="mb-4 flex items-center justify-between gap-2">
                                <div>
                                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                        Market Pulse Snapshot
                                    </div>
                                    <h2 className="font-display mt-0.5 text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                        Top Live R-Factor Leaders
                                    </h2>
                                </div>
                                <Link
                                    href="/desk/market-pulse"
                                    className="text-xs font-medium text-[#070709] hover:underline dark:text-slate-200"
                                >
                                    View All →
                                </Link>
                            </div>
                            <div className="space-y-2.5">
                                {topPulse.map((item) => (
                                    <div
                                        key={item.symbol}
                                        className="flex items-center justify-between gap-3 rounded-[12px] bg-[#f5f5f5] px-3.5 py-2.5 dark:bg-[#121722]"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-semibold text-[#070709] dark:text-white">
                                                    {item.symbol}
                                                </span>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                        item.bias === "Bullish"
                                                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                    }`}
                                                >
                                                    {item.activityTag}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 truncate text-[11px] text-[#60606c] dark:text-slate-400">
                                                {item.sectorName} · {item.oiBuildup}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-3 font-mono">
                                            <div className="text-right">
                                                <div className="text-xs font-semibold text-[#070709] dark:text-slate-100">
                                                    {formatInr(item.ltp)}
                                                </div>
                                                <div
                                                    className={`text-[11px] font-semibold ${
                                                        item.changePercent >= 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400"
                                                    }`}
                                                >
                                                    {item.changePercent >= 0 ? "+" : ""}
                                                    {item.changePercent.toFixed(2)}%
                                                </div>
                                            </div>
                                            <span className="rounded-full bg-[#d7e6f5] px-2.5 py-1 text-xs font-semibold text-[#070709] dark:bg-[#2597d0]/20 dark:text-sky-300">
                                                {item.rFactor.toFixed(2)}
                                            </span>
                                            <a
                                                href={tradingViewUrl(item.symbol)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-[#2597d0] hover:opacity-75"
                                            >
                                                ↗
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="letters-card p-6 sm:p-7">
                            <div className="mb-4 flex items-center justify-between gap-2">
                                <div>
                                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#8b8b8b]">
                                        Sector Scope Snapshot
                                    </div>
                                    <h2 className="font-display mt-0.5 text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                                        Leading Sectors by Avg R-Factor
                                    </h2>
                                </div>
                                <Link
                                    href="/desk/sector-scope"
                                    className="text-xs font-medium text-[#070709] hover:underline dark:text-slate-200"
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
                                            className="rounded-[12px] bg-[#f5f5f5] px-3.5 py-3 dark:bg-[#121722]"
                                        >
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-[#070709] dark:text-white">
                                                        {sec.sectorName}
                                                    </span>
                                                    <span className="font-mono text-[10px] text-[#8b8b8b]">
                                                        {sec.advancers}↑ / {sec.decliners}↓
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2.5 font-mono">
                                                    <span
                                                        className={`font-semibold ${
                                                            sec.avgChangePct >= 0
                                                                ? "text-emerald-700 dark:text-emerald-400"
                                                                : "text-rose-600 dark:text-rose-400"
                                                        }`}
                                                    >
                                                        {sec.avgChangePct >= 0 ? "+" : ""}
                                                        {sec.avgChangePct.toFixed(2)}%
                                                    </span>
                                                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#070709] dark:bg-[#1a2232] dark:text-slate-200">
                                                        RF {sec.avgRFactor.toFixed(2)}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e5e5ed] dark:bg-[#1c2434]">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${
                                                        sec.bias === "Bullish"
                                                            ? "bg-[#2597d0]"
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

            {/* 6 Pro Desk Module Launchers */}
            <section className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-[20px] font-semibold tracking-[-0.03em] text-[#070709] dark:text-white">
                        All Six Pro Desk Workbenches
                    </h2>
                    <span className="font-mono text-xs text-[#8b8b8b]">
                        {DESK_MODULES.length} Live Modules
                    </span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {DESK_MODULES.map((mod) => (
                        <Link
                            key={mod.slug}
                            href={mod.href}
                            className="letters-card group flex flex-col justify-between p-6 transition-transform duration-150 hover:-translate-y-0.5"
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709] bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#070709] dark:border-[#2c364b] dark:bg-[#141a26] dark:text-slate-200">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                        <span>{mod.badge}</span>
                                    </span>
                                    <span className="text-xs font-medium text-[#60606c] transition-transform group-hover:translate-x-0.5 group-hover:text-[#070709] dark:text-slate-400">
                                        Launch →
                                    </span>
                                </div>
                                <h3 className="font-display mt-4 text-[18px] font-semibold tracking-[-0.02em] text-[#070709] dark:text-white">
                                    {mod.title}
                                </h3>
                                <p className="mt-1.5 text-[13px] leading-[1.49] text-[#60606c] dark:text-slate-400">
                                    {mod.description}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
}
