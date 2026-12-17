"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import MoneyFlowChart from "@/components/MoneyFlowChart";
import TerminalLoader from "@/components/TerminalLoader";
import {
    MONEY_FLOW_SAMPLE_DATA,
    type SectorFlowItem,
    type StockFlowItem,
} from "@/data/moneyFlowData";
import {
    NSE_FLOW_UNIVERSE,
    NSE_UNIVERSE_BY_YAHOO,
    computeMoneyFlowFromQuotes,
    decodeYahooPricingData,
    extractYahooWsPayload,
    type YahooQuoteSnapshot,
} from "@/lib/yahooMoneyFlow";

type DataMode = "live" | "example";
type WsStatus = "idle" | "loading" | "connecting" | "connected" | "error";

interface SnapshotApiResponse {
    ok: boolean;
    count: number;
    fetchedAt: string;
    quotes: YahooQuoteSnapshot[];
}

const inrFmt = new Intl.NumberFormat("en-IN");

function formatTimeIst(ms: number): string {
    return new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    }).format(new Date(ms));
}

export default function YahooLiveMoneyFlow() {
    const [mode, setMode] = useState<DataMode>("live");
    const [wsStatus, setWsStatus] = useState<WsStatus>("loading");
    const [tickCount, setTickCount] = useState(0);
    const [lastUpdated, setLastUpdated] = useState<string>("");
    const [animateParticles, setAnimateParticles] = useState(true);

    const [liveFlow, setLiveFlow] = useState<{
        sectors: SectorFlowItem[];
        stocks: StockFlowItem[];
        totalInflow: number;
        totalOutflow: number;
    } | null>(null);

    // Mutable live quote store & dirty flags so WebSocket ticks batch into 1s UI updates
    const quotesMapRef = useRef<Map<string, YahooQuoteSnapshot>>(new Map());
    const pendingDirtyRef = useRef(false);
    const tickCountRef = useRef(0);
    const wsRef = useRef<WebSocket | null>(null);

    const flushLiveFlow = useCallback(() => {
        if (quotesMapRef.current.size === 0) return;
        const computed = computeMoneyFlowFromQuotes(quotesMapRef.current.values());
        setLiveFlow(computed);
        setTickCount(tickCountRef.current);
        setLastUpdated(formatTimeIst(Date.now()));
        pendingDirtyRef.current = false;
    }, []);

    const loadInitialSnapshot = useCallback(async () => {
        setWsStatus("loading");

        try {
            const res = await fetch("/api/yahoo-flow", { cache: "no-store" });
            if (!res.ok) throw new Error(`Snapshot HTTP ${res.status}`);
            const payload = (await res.json()) as SnapshotApiResponse;

            if (!payload.ok || payload.quotes.length === 0) {
                throw new Error("Yahoo Finance snapshot returned no quotes");
            }

            const nextMap = new Map<string, YahooQuoteSnapshot>();
            for (const q of payload.quotes) {
                nextMap.set(q.yahooSymbol, q);
            }
            quotesMapRef.current = nextMap;
            flushLiveFlow();
            return true;
        } catch {
            setWsStatus("error");
            return false;
        }
    }, [flushLiveFlow]);

    useEffect(() => {
        if (mode !== "live") {
            wsRef.current?.close();
            wsRef.current = null;
            return;
        }

        let cancelled = false;
        let flushTimer: ReturnType<typeof setInterval> | null = null;
        let syncTimer: ReturnType<typeof setInterval> | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

        const connectWebSocket = () => {
            if (cancelled) return;
            setWsStatus("connecting");

            try {
                const ws = new WebSocket("wss://streamer.finance.yahoo.com");
                wsRef.current = ws;

                ws.onopen = () => {
                    if (cancelled) {
                        ws.close();
                        return;
                    }
                    setWsStatus("connected");
                    ws.send(
                        JSON.stringify({
                            subscribe: NSE_FLOW_UNIVERSE.map((u) => u.yahooSymbol),
                        })
                    );
                };

                ws.onmessage = (event) => {
                    const base64Payload = extractYahooWsPayload(event.data);
                    if (!base64Payload) return;

                    const decoded = decodeYahooPricingData(base64Payload);
                    if (!decoded?.id || typeof decoded.price !== "number") return;

                    const universeEntry = NSE_UNIVERSE_BY_YAHOO.get(decoded.id);
                    if (!universeEntry) return;

                    const prev = quotesMapRef.current.get(decoded.id);
                    const prevPrice = prev?.price ?? decoded.price;
                    const prevVol = prev?.dayVolume ?? decoded.dayVolume ?? 0;
                    const nextVol = decoded.dayVolume ?? prevVol;

                    const deltaVol =
                        decoded.lastSize && decoded.lastSize > 0
                            ? decoded.lastSize
                            : Math.max(0, nextVol - prevVol);
                    const deltaCr = (deltaVol * decoded.price) / 1e7;

                    const isPositiveTick =
                        decoded.price > prevPrice ||
                        (decoded.price === prevPrice && (decoded.change ?? 0) >= 0);

                    const updated: YahooQuoteSnapshot = {
                        yahooSymbol: decoded.id,
                        symbol: universeEntry.symbol,
                        sectorId: universeEntry.sectorId,
                        sectorName: universeEntry.sectorName,
                        price: decoded.price,
                        previousClose:
                            decoded.previousClose ?? prev?.previousClose ?? decoded.price,
                        change: decoded.change ?? prev?.change ?? 0,
                        changePercent:
                            decoded.changePercent ?? prev?.changePercent ?? 0,
                        dayVolume: nextVol,
                        avgVolume20d: prev?.avgVolume20d ?? Math.max(1, nextVol),
                        liveBuyCr:
                            (prev?.liveBuyCr ?? 0) + (isPositiveTick ? deltaCr : 0),
                        liveSellCr:
                            (prev?.liveSellCr ?? 0) + (!isPositiveTick ? deltaCr : 0),
                        lastUpdatedMs: Date.now(),
                    };

                    quotesMapRef.current.set(decoded.id, updated);
                    tickCountRef.current += 1;
                    pendingDirtyRef.current = true;
                };

                ws.onerror = () => {
                    if (!cancelled) setWsStatus("error");
                };

                ws.onclose = () => {
                    if (!cancelled) {
                        setWsStatus("connecting");
                        reconnectTimer = setTimeout(connectWebSocket, 3000);
                    }
                };
            } catch {
                if (!cancelled) {
                    setWsStatus("error");
                    reconnectTimer = setTimeout(connectWebSocket, 5000);
                }
            }
        };

        async function startStream() {
            const ok = await loadInitialSnapshot();
            if (cancelled || !ok) return;

            connectWebSocket();

            flushTimer = setInterval(() => {
                if (pendingDirtyRef.current) {
                    flushLiveFlow();
                }
            }, 1000);

            // Periodic 30s REST reconciliation keeps less-active stocks fresh too
            syncTimer = setInterval(() => {
                void (async () => {
                    try {
                        const res = await fetch("/api/yahoo-flow", { cache: "no-store" });
                        if (!res.ok || cancelled) return;
                        const payload = (await res.json()) as SnapshotApiResponse;
                        if (!payload.ok) return;
                        for (const q of payload.quotes) {
                            const existing = quotesMapRef.current.get(q.yahooSymbol);
                            quotesMapRef.current.set(q.yahooSymbol, {
                                ...q,
                                liveBuyCr: existing?.liveBuyCr ?? 0,
                                liveSellCr: existing?.liveSellCr ?? 0,
                            });
                        }
                        flushLiveFlow();
                    } catch {
                        // Keep existing live stream running
                    }
                })();
            }, 30_000);
        }

        startStream();

        return () => {
            cancelled = true;
            if (flushTimer) clearInterval(flushTimer);
            if (syncTimer) clearInterval(syncTimer);
            if (reconnectTimer) clearTimeout(reconnectTimer);
            wsRef.current?.close();
            wsRef.current = null;
        };
    }, [mode, loadInitialSnapshot, flushLiveFlow]);

    const showingLive = mode === "live" && liveFlow !== null;

    const activeDataset = useMemo(() => {
        if (showingLive && liveFlow) {
            return {
                sectors: liveFlow.sectors,
                stocks: liveFlow.stocks,
                totalInflow: liveFlow.totalInflow,
                totalOutflow: liveFlow.totalOutflow,
            };
        }
        return {
            sectors: MONEY_FLOW_SAMPLE_DATA.sectors,
            stocks: MONEY_FLOW_SAMPLE_DATA.stocks,
            totalInflow:
                MONEY_FLOW_SAMPLE_DATA.totalInflow ??
                MONEY_FLOW_SAMPLE_DATA.sectors.reduce((a, b) => a + b.inflow, 0),
            totalOutflow:
                MONEY_FLOW_SAMPLE_DATA.totalOutflow ??
                MONEY_FLOW_SAMPLE_DATA.sectors.reduce((a, b) => a + b.outflow, 0),
        };
    }, [showingLive, liveFlow]);

    const telemetry = useMemo(() => {
        const net = activeDataset.totalInflow - activeDataset.totalOutflow;
        const totalVol = Math.max(
            1,
            activeDataset.totalInflow + activeDataset.totalOutflow
        );
        const inflowPct = Math.round((activeDataset.totalInflow / totalVol) * 100);
        const surgeSectors = activeDataset.sectors.filter((s) => s.surge);
        const topInflowStocks = activeDataset.stocks
            .filter((s) => s.direction === "inflow")
            .slice(0, 5);
        const topOutflowStocks = activeDataset.stocks
            .filter((s) => s.direction === "outflow")
            .slice(0, 5);
        const topNetSectors = [...activeDataset.sectors]
            .sort((a, b) => b.inflow - b.outflow - (a.inflow - a.outflow))
            .slice(0, 6);

        return {
            net,
            inflowPct,
            surgeSectors,
            topInflowStocks,
            topOutflowStocks,
            topNetSectors,
        };
    }, [activeDataset]);

    const statusMeta = (() => {
        if (mode === "example") {
            return { dot: undefined, text: undefined };
        }
        switch (wsStatus) {
            case "connected":
                return {
                    dot: "bg-emerald-500 animate-pulse",
                    text: `Yahoo WS · ${tickCount} ticks${lastUpdated ? ` · ${lastUpdated}` : ""}`,
                };
            case "connecting":
                return {
                    dot: "bg-amber-500 animate-pulse",
                    text: "Connecting WS...",
                };
            case "loading":
                return {
                    dot: "bg-sky-500 animate-pulse",
                    text: "Fetching NSE quotes...",
                };
            case "error":
                return {
                    dot: "bg-rose-500",
                    text: liveFlow ? "Snapshot only" : "Offline fallback",
                };
            default:
                return {
                    dot: "bg-slate-400",
                    text: "WS closed",
                };
        }
    })();

    const toggleMode = () =>
        setMode((prev) => (prev === "live" ? "example" : "live"));

    return (
        <div className="space-y-5">
            {/* Institutional Flow Telemetry Deck */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:px-6 dark:border-[#222b3c] dark:bg-[#0d1118]">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-6">
                    <div>
                        <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                            Institutional Flow Desk
                        </div>
                        <h1 className="font-display text-lg font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
                            Sector-to-Stock Capital Stream
                        </h1>
                    </div>

                    {/* KPI Pills */}
                    <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:px-3.5 dark:border-[#222b3c] dark:bg-[#131823]">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Net Delta
                            </div>
                            <div
                                className={`font-mono text-sm font-extrabold tabular-nums sm:text-base ${
                                    telemetry.net >= 0
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {telemetry.net >= 0 ? "+" : "-"}₹
                                {inrFmt.format(Math.round(Math.abs(telemetry.net)))} cr
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:px-3.5 dark:border-[#222b3c] dark:bg-[#131823]">
                            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:gap-4 dark:text-slate-400">
                                <span>Flow Balance</span>
                                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                                    {telemetry.inflowPct}% IN
                                </span>
                            </div>
                            <div className="mt-1.5 flex h-2 w-full min-w-[80px] overflow-hidden rounded-full bg-rose-500/30 sm:w-28">
                                <div
                                    style={{ width: `${telemetry.inflowPct}%` }}
                                    className="h-full bg-emerald-600 dark:bg-emerald-400"
                                />
                            </div>
                        </div>

                        <div className="col-span-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 sm:col-span-1 sm:px-3.5 dark:border-amber-500/25 dark:bg-amber-500/10">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                Surge Sectors
                            </div>
                            <div className="font-mono text-sm font-extrabold text-amber-900 tabular-nums sm:text-base dark:text-amber-300">
                                {telemetry.surgeSectors.length} ACTIVE
                            </div>
                        </div>
                    </div>
                </div>

                {/* Controls: Data Mode + Particle Play/Pause + Heatmap Jump */}
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start lg:justify-end">
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                        <button
                            type="button"
                            onClick={() => setMode("live")}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-all sm:px-3 sm:text-xs ${
                                mode === "live"
                                    ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            Live Stream
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("example")}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-all sm:px-3 sm:text-xs ${
                                mode === "example"
                                    ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            Sample
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setAnimateParticles((p) => !p)}
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-slate-800 transition-colors hover:bg-slate-50 sm:px-3 sm:text-xs dark:border-[#242e42] dark:bg-[#131822] dark:text-slate-200 dark:hover:bg-[#1b2230]"
                        >
                            {animateParticles ? "⏸ Pause" : "▶ Play"}
                        </button>

                        <Link
                            href="/heatmap"
                            className="rounded-xl border border-slate-200 bg-slate-950 px-3 py-1.5 text-[11px] font-extrabold text-white transition-colors hover:bg-slate-800 sm:px-3.5 sm:text-xs dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                        >
                            Heatmap →
                        </Link>
                    </div>
                </div>
            </section>

            {/* Primary Sankey Flow Canvas */}
            <div className="relative">
                {mode === "live" && wsStatus === "loading" && !liveFlow && (
                    <TerminalLoader
                        variant="overlay"
                        title="Streaming NSE Capital Flow"
                        subtitle="Fetching 45 Equities · Yahoo Finance"
                    />
                )}
                {showingLive && liveFlow ? (
                    <MoneyFlowChart
                        sectors={liveFlow.sectors}
                        stocks={liveFlow.stocks}
                        totalInflow={liveFlow.totalInflow}
                        totalOutflow={liveFlow.totalOutflow}
                        badgeLabel={wsStatus === "connected" ? "Live WS" : "Live Snapshot"}
                        statusText={statusMeta.text}
                        statusDotClass={statusMeta.dot}
                        onBadgeClick={toggleMode}
                        animateParticles={animateParticles}
                        footerNote={`Yahoo Finance · ${NSE_FLOW_UNIVERSE.length} NSE`}
                    />
                ) : (
                    <MoneyFlowChart
                        sectors={MONEY_FLOW_SAMPLE_DATA.sectors}
                        stocks={MONEY_FLOW_SAMPLE_DATA.stocks}
                        links={MONEY_FLOW_SAMPLE_DATA.links}
                        totalInflow={MONEY_FLOW_SAMPLE_DATA.totalInflow}
                        totalOutflow={MONEY_FLOW_SAMPLE_DATA.totalOutflow}
                        badgeLabel="Example"
                        statusText={mode === "live" ? statusMeta.text : undefined}
                        statusDotClass={mode === "live" ? statusMeta.dot : undefined}
                        onBadgeClick={toggleMode}
                        animateParticles={animateParticles}
                        footerNote="Example data"
                    />
                )}
            </div>

            {/* Bottom Flow Leaders & Sector Net Breakdown */}
            <section className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
                {/* Top Inflow Stocks */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                    <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            ▲ Top Inflow Leaders
                        </h3>
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                            ₹ CRORES
                        </span>
                    </div>
                    <div className="space-y-2">
                        {telemetry.topInflowStocks.map((st) => (
                            <div
                                key={st.symbol}
                                className="flex items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2 dark:border-emerald-500/20 dark:bg-emerald-500/10"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-extrabold text-slate-950 dark:text-white">
                                        {st.symbol}
                                    </span>
                                    {st.surge && (
                                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                                            ⚡ SURGE
                                        </span>
                                    )}
                                </div>
                                <span className="font-mono text-xs font-extrabold text-emerald-700 tabular-nums dark:text-emerald-300">
                                    +₹{inrFmt.format(Math.round(st.value))} cr
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Top Outflow Stocks */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                    <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                            ▼ Top Outflow Pressure
                        </h3>
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                            ₹ CRORES
                        </span>
                    </div>
                    <div className="space-y-2">
                        {telemetry.topOutflowStocks.map((st) => (
                            <div
                                key={st.symbol}
                                className="flex items-center justify-between rounded-xl border border-rose-200/70 bg-rose-50/50 px-3 py-2 dark:border-rose-500/20 dark:bg-rose-500/10"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-extrabold text-slate-950 dark:text-white">
                                        {st.symbol}
                                    </span>
                                    {st.surge && (
                                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                                            ⚡ SURGE
                                        </span>
                                    )}
                                </div>
                                <span className="font-mono text-xs font-extrabold text-rose-600 tabular-nums dark:text-rose-300">
                                    -₹{inrFmt.format(Math.round(st.value))} cr
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Net Sector Leaders */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm md:col-span-2 xl:col-span-1 dark:border-[#222b3c] dark:bg-[#0d1118]">
                    <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                            Top Net Sector Flows
                        </h3>
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                            NET ₹ CR
                        </span>
                    </div>
                    <div className="space-y-2">
                        {telemetry.topNetSectors.map((sec) => {
                            const net = sec.inflow - sec.outflow;
                            const pos = net >= 0;
                            return (
                                <Link
                                    key={sec.id}
                                    href={`/heatmap?sector=${encodeURIComponent(sec.id)}`}
                                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 transition-colors hover:border-slate-400 dark:border-[#20293a] dark:bg-[#131823] dark:hover:border-emerald-500/40"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                            {sec.name}
                                        </span>
                                        {sec.surge && (
                                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                                        )}
                                    </div>
                                    <span
                                        className={`font-mono text-xs font-extrabold tabular-nums ${
                                            pos
                                                ? "text-emerald-700 dark:text-emerald-400"
                                                : "text-rose-600 dark:text-rose-400"
                                        }`}
                                    >
                                        {pos ? "+" : "-"}₹{inrFmt.format(Math.round(Math.abs(net)))} cr
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>
        </div>
    );
}
