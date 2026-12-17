"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import MoneyFlowChart from "@/components/MoneyFlowChart";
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
                    dot: "bg-red-500",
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

    return showingLive ? (
        <MoneyFlowChart
            sectors={liveFlow.sectors}
            stocks={liveFlow.stocks}
            totalInflow={liveFlow.totalInflow}
            totalOutflow={liveFlow.totalOutflow}
            badgeLabel={wsStatus === "connected" ? "Live WS" : "Live Snapshot"}
            statusText={statusMeta.text}
            statusDotClass={statusMeta.dot}
            onBadgeClick={toggleMode}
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
            footerNote="Example data"
        />
    );
}