"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
    NSE_FLOW_UNIVERSE,
    NSE_UNIVERSE_BY_YAHOO,
    decodeYahooPricingData,
    extractYahooWsPayload,
    type NiftyBenchmarkSnapshot,
    type YahooQuoteSnapshot,
} from "@/lib/yahooMoneyFlow";

export type LiveWsStatus = "loading" | "connecting" | "connected" | "error";

interface SnapshotApiResponse {
    ok: boolean;
    count: number;
    fetchedAt: string;
    nifty?: NiftyBenchmarkSnapshot | null;
    quotes: YahooQuoteSnapshot[];
}

interface QuoteApiResponse {
    ok: boolean;
    error?: string;
    quote?: YahooQuoteSnapshot;
}

const CUSTOM_STORAGE_KEY = "trademaster-custom-nse-tickers";
const EMPTY_CUSTOM: string[] = [];
const customListeners = new Set<() => void>();
let cachedCustomRaw: string | null = null;
let cachedCustomArr: string[] = EMPTY_CUSTOM;

function readCustomTickers(): string[] {
    if (typeof window === "undefined") return EMPTY_CUSTOM;
    try {
        const raw = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
        if (raw === cachedCustomRaw) return cachedCustomArr;
        cachedCustomRaw = raw;
        if (!raw) {
            cachedCustomArr = EMPTY_CUSTOM;
            return cachedCustomArr;
        }
        const parsed = JSON.parse(raw);
        cachedCustomArr = Array.isArray(parsed)
            ? parsed.filter((s): s is string => typeof s === "string")
            : EMPTY_CUSTOM;
        return cachedCustomArr;
    } catch {
        return EMPTY_CUSTOM;
    }
}

function getServerCustomTickers(): string[] {
    return EMPTY_CUSTOM;
}

function subscribeCustomTickers(listener: () => void): () => void {
    customListeners.add(listener);
    const onStorage = (e: StorageEvent) => {
        if (e.key === CUSTOM_STORAGE_KEY) listener();
    };
    if (typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
    }
    return () => {
        customListeners.delete(listener);
        if (typeof window !== "undefined") {
            window.removeEventListener("storage", onStorage);
        }
    };
}

function writeCustomTickers(next: string[]) {
    try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(CUSTOM_STORAGE_KEY, serialized);
        cachedCustomRaw = serialized;
        cachedCustomArr = next;
    } catch {
        // Ignore storage write errors
    }
    for (const listener of customListeners) {
        listener();
    }
}

export interface UseLiveNseFeedResult {
    wsStatus: LiveWsStatus;
    isInitialLoading: boolean;
    hasError: boolean;
    quotes: YahooQuoteSnapshot[];
    nifty: NiftyBenchmarkSnapshot | null;
    tickCount: number;
    lastUpdatedMs: number | null;
    customSymbols: string[];
    addCustomSymbol: (
        rawSymbol: string
    ) => Promise<{ ok: boolean; symbol?: string; error?: string }>;
    removeCustomSymbol: (symbol: string) => void;
    refresh: () => Promise<void>;
}

/**
 * Live-only client hook connecting to `/api/yahoo-flow` (205 NSE F&O stocks),
 * `/api/yahoo-quote` (on-demand `.NS` lookup), and `wss://streamer.finance.yahoo.com`.
 */
export function useLiveNseFeed(): UseLiveNseFeedResult {
    const [wsStatus, setWsStatus] = useState<LiveWsStatus>("loading");
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [quotes, setQuotes] = useState<YahooQuoteSnapshot[]>([]);
    const [nifty, setNifty] = useState<NiftyBenchmarkSnapshot | null>(null);
    const [tickCount, setTickCount] = useState(0);
    const [lastUpdatedMs, setLastUpdatedMs] = useState<number | null>(null);

    const customSymbols = useSyncExternalStore(
        subscribeCustomTickers,
        readCustomTickers,
        getServerCustomTickers
    );

    const quotesMapRef = useRef<Map<string, YahooQuoteSnapshot>>(new Map());
    const niftyRef = useRef<NiftyBenchmarkSnapshot | null>(null);
    const dirtyRef = useRef(false);
    const tickCountRef = useRef(0);
    const wsRef = useRef<WebSocket | null>(null);

    const flushToState = useCallback(() => {
        if (quotesMapRef.current.size === 0) return;
        setQuotes(Array.from(quotesMapRef.current.values()));
        if (niftyRef.current) setNifty({ ...niftyRef.current });
        setTickCount(tickCountRef.current);
        setLastUpdatedMs(Date.now());
        dirtyRef.current = false;
    }, []);

    const fetchCustomQuotes = useCallback(async (symbols: string[]) => {
        if (symbols.length === 0) return;
        await Promise.allSettled(
            symbols.map(async (sym) => {
                const res = await fetch(
                    `/api/yahoo-quote?symbol=${encodeURIComponent(sym)}`,
                    { cache: "no-store" }
                );
                if (!res.ok) return;
                const payload = (await res.json()) as QuoteApiResponse;
                if (payload.ok && payload.quote) {
                    const prev = quotesMapRef.current.get(payload.quote.yahooSymbol);
                    quotesMapRef.current.set(payload.quote.yahooSymbol, {
                        ...payload.quote,
                        liveBuyCr: prev?.liveBuyCr ?? 0,
                        liveSellCr: prev?.liveSellCr ?? 0,
                    });
                }
            })
        );
    }, []);

    const fetchSnapshot = useCallback(
        async (forceRefresh = false): Promise<boolean> => {
            try {
                const url = forceRefresh
                    ? "/api/yahoo-flow?refresh=1"
                    : "/api/yahoo-flow";
                const res = await fetch(url, { cache: "no-store" });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const payload = (await res.json()) as SnapshotApiResponse;
                if (!payload.ok || payload.quotes.length === 0) return false;

                const nextMap = new Map<string, YahooQuoteSnapshot>();
                // Preserve any active custom quotes across universe refreshes
                for (const [key, val] of quotesMapRef.current.entries()) {
                    if (!NSE_UNIVERSE_BY_YAHOO.has(key)) {
                        nextMap.set(key, val);
                    }
                }
                for (const q of payload.quotes) {
                    const prev = quotesMapRef.current.get(q.yahooSymbol);
                    nextMap.set(q.yahooSymbol, {
                        ...q,
                        liveBuyCr: prev?.liveBuyCr ?? 0,
                        liveSellCr: prev?.liveSellCr ?? 0,
                    });
                }
                quotesMapRef.current = nextMap;
                if (payload.nifty) niftyRef.current = payload.nifty;

                await fetchCustomQuotes(readCustomTickers());
                setHasError(false);
                flushToState();
                return true;
            } catch {
                setHasError(quotesMapRef.current.size === 0);
                return false;
            }
        },
        [fetchCustomQuotes, flushToState]
    );

    const addCustomSymbol = useCallback(
        async (
            rawSymbol: string
        ): Promise<{ ok: boolean; symbol?: string; error?: string }> => {
            const cleaned = rawSymbol.trim().toUpperCase().replace(/\.NS$/i, "");
            if (!cleaned) {
                return { ok: false, error: "Enter a valid NSE symbol (e.g. SUZLON)." };
            }

            try {
                const res = await fetch(
                    `/api/yahoo-quote?symbol=${encodeURIComponent(cleaned)}`,
                    { cache: "no-store" }
                );
                const payload = (await res.json()) as QuoteApiResponse;
                if (!res.ok || !payload.ok || !payload.quote) {
                    return {
                        ok: false,
                        error:
                            payload.error ??
                            `Ticker "${cleaned}.NS" not found on Yahoo Finance.`,
                    };
                }

                const q = payload.quote;
                quotesMapRef.current.set(q.yahooSymbol, q);

                const currentCustom = readCustomTickers();
                if (
                    !NSE_UNIVERSE_BY_YAHOO.has(q.yahooSymbol) &&
                    !currentCustom.includes(q.symbol)
                ) {
                    writeCustomTickers([...currentCustom, q.symbol]);
                }

                if (wsRef.current?.readyState === 1) {
                    wsRef.current.send(
                        JSON.stringify({ subscribe: [q.yahooSymbol] })
                    );
                }

                flushToState();
                return { ok: true, symbol: q.symbol };
            } catch {
                return { ok: false, error: "Network error looking up ticker." };
            }
        },
        [flushToState]
    );

    const removeCustomSymbol = useCallback(
        (symbol: string) => {
            const cleaned = symbol.trim().toUpperCase().replace(/\.NS$/i, "");
            const next = readCustomTickers().filter((s) => s !== cleaned);
            writeCustomTickers(next);
            const yahooSym = `${cleaned}.NS`;
            if (!NSE_UNIVERSE_BY_YAHOO.has(yahooSym)) {
                quotesMapRef.current.delete(yahooSym);
                setQuotes(Array.from(quotesMapRef.current.values()));
            }
        },
        []
    );

    const refresh = useCallback(async () => {
        setWsStatus("loading");
        const ok = await fetchSnapshot(true);
        setIsInitialLoading(false);
        setWsStatus(
            ok
                ? wsRef.current?.readyState === 1
                    ? "connected"
                    : "connecting"
                : "error"
        );
    }, [fetchSnapshot]);

    useEffect(() => {
        let cancelled = false;
        let flushTimer: ReturnType<typeof setInterval> | null = null;
        let syncTimer: ReturnType<typeof setInterval> | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

        const connectWs = () => {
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
                    const customSubs = readCustomTickers().map((s) => `${s}.NS`);
                    ws.send(
                        JSON.stringify({
                            subscribe: Array.from(
                                new Set([
                                    "^NSEI",
                                    ...NSE_FLOW_UNIVERSE.map((u) => u.yahooSymbol),
                                    ...customSubs,
                                ])
                            ),
                        })
                    );
                };

                ws.onmessage = (event) => {
                    const base64Payload = extractYahooWsPayload(event.data);
                    if (!base64Payload) return;

                    const decoded = decodeYahooPricingData(base64Payload);
                    if (!decoded?.id || typeof decoded.price !== "number") return;

                    if (decoded.id === "^NSEI") {
                        const prev = niftyRef.current;
                        const prevClose =
                            decoded.previousClose ?? prev?.previousClose ?? decoded.price;
                        const change =
                            decoded.change ??
                            (prevClose > 0 ? decoded.price - prevClose : prev?.change ?? 0);
                        const changePercent =
                            decoded.changePercent ??
                            (prevClose > 0
                                ? (change / prevClose) * 100
                                : prev?.changePercent ?? 0);
                        niftyRef.current = {
                            symbol: "^NSEI",
                            price: decoded.price,
                            previousClose: prevClose,
                            change,
                            changePercent,
                            lastUpdatedMs: Date.now(),
                        };
                        dirtyRef.current = true;
                        return;
                    }

                    const prev = quotesMapRef.current.get(decoded.id);
                    const entry = NSE_UNIVERSE_BY_YAHOO.get(decoded.id);
                    if (!entry && !prev) return;

                    const cleanSymbol =
                        entry?.symbol ?? prev?.symbol ?? decoded.id.replace(/\.NS$/i, "");
                    const sectorId = entry?.sectorId ?? prev?.sectorId ?? "custom";
                    const sectorName =
                        entry?.sectorName ?? prev?.sectorName ?? "Custom Lookup";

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

                    const prevClose =
                        decoded.previousClose ?? prev?.previousClose ?? decoded.price;
                    const change =
                        decoded.change ??
                        (prevClose > 0 ? decoded.price - prevClose : prev?.change ?? 0);
                    const changePercent =
                        decoded.changePercent ??
                        (prevClose > 0
                            ? (change / prevClose) * 100
                            : prev?.changePercent ?? 0);

                    quotesMapRef.current.set(decoded.id, {
                        yahooSymbol: decoded.id,
                        symbol: cleanSymbol,
                        name: prev?.name ?? cleanSymbol,
                        sectorId,
                        sectorName,
                        isFnO: prev?.isFnO ?? entry?.isFnO ?? false,
                        price: decoded.price,
                        previousClose: prevClose,
                        change,
                        changePercent,
                        dayVolume: nextVol,
                        avgVolume20d: prev?.avgVolume20d ?? Math.max(1, nextVol),
                        open: prev?.open ?? prevClose,
                        high:
                            prev?.high !== undefined
                                ? Math.max(prev.high, decoded.price)
                                : decoded.price,
                        low:
                            prev?.low !== undefined
                                ? Math.min(prev.low, decoded.price)
                                : decoded.price,
                        prevHigh: prev?.prevHigh,
                        prevLow: prev?.prevLow,
                        high20d: prev?.high20d,
                        low20d: prev?.low20d,
                        sma20: prev?.sma20,
                        liveBuyCr:
                            (prev?.liveBuyCr ?? 0) + (isPositiveTick ? deltaCr : 0),
                        liveSellCr:
                            (prev?.liveSellCr ?? 0) + (!isPositiveTick ? deltaCr : 0),
                        lastUpdatedMs: Date.now(),
                    });

                    tickCountRef.current += 1;
                    dirtyRef.current = true;
                };

                ws.onerror = () => {
                    if (!cancelled) setWsStatus("error");
                };

                ws.onclose = () => {
                    if (!cancelled) {
                        setWsStatus("connecting");
                        reconnectTimer = setTimeout(connectWs, 3500);
                    }
                };
            } catch {
                if (!cancelled) {
                    setWsStatus("error");
                    reconnectTimer = setTimeout(connectWs, 5000);
                }
            }
        };

        async function start() {
            const ok = await fetchSnapshot(false);
            if (cancelled) return;
            setIsInitialLoading(false);

            if (!ok) {
                setWsStatus("error");
                return;
            }

            connectWs();

            flushTimer = setInterval(() => {
                if (dirtyRef.current) flushToState();
            }, 1000);

            syncTimer = setInterval(() => {
                void fetchSnapshot(false);
            }, 30_000);
        }

        void start();

        return () => {
            cancelled = true;
            if (flushTimer) clearInterval(flushTimer);
            if (syncTimer) clearInterval(syncTimer);
            if (reconnectTimer) clearTimeout(reconnectTimer);
            wsRef.current?.close();
            wsRef.current = null;
        };
    }, [fetchSnapshot, flushToState]);

    return {
        wsStatus,
        isInitialLoading,
        hasError,
        quotes,
        nifty,
        tickCount,
        lastUpdatedMs,
        customSymbols,
        addCustomSymbol,
        removeCustomSymbol,
        refresh,
    };
}
