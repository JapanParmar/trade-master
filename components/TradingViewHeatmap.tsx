"use client";

import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";
import {
    NSE_MARKET_CAP_CR,
    SP500_HEATMAP_SAMPLE,
    getSectorBadgeColor,
    type HeatmapColorBy,
    type HeatmapGroupBy,
    type HeatmapSizeBy,
    type HeatmapStockItem,
    type HeatmapUniverse,
} from "@/data/heatmapData";
import {
    computeSquarifiedTreemap,
    type TreemapInputItem,
} from "@/lib/treemap";
import {
    NSE_FLOW_UNIVERSE,
    NSE_UNIVERSE_BY_YAHOO,
    decodeYahooPricingData,
    extractYahooWsPayload,
    type YahooQuoteSnapshot,
} from "@/lib/yahooMoneyFlow";

/* -------------------------------------------------------------------------- */
/*                                 Types                                      */
/* -------------------------------------------------------------------------- */

type WsStatus = "idle" | "loading" | "connecting" | "connected" | "error";

interface SnapshotApiResponse {
    ok: boolean;
    count: number;
    fetchedAt: string;
    quotes: YahooQuoteSnapshot[];
}

interface SectorTreemapInput extends TreemapInputItem {
    sectorId: string;
    sectorName: string;
    stocks: HeatmapStockItem[];
}

interface StockTreemapInput extends TreemapInputItem {
    stock: HeatmapStockItem;
}

interface HoveredTileState {
    stock: HeatmapStockItem;
    x: number;
    y: number;
    containerW: number;
    containerH: number;
}

interface TileColors {
    bg: string;
    fg: string;
    mutedFg: string;
    accent: string;
    isExtreme: boolean;
}

/* -------------------------------------------------------------------------- */
/*                           Color & Number Helpers                           */
/* -------------------------------------------------------------------------- */

const DARK_LEGEND_STEPS = [
    { label: "-3%", color: "#e11d48", fg: "#ffffff" },
    { label: "-2%", color: "#9f1239", fg: "#ffffff" },
    { label: "-1%", color: "#4c1d2e", fg: "#ffe4e6" },
    { label: "0%", color: "#1e2533", fg: "#cbd5e1" },
    { label: "+1%", color: "#0b4f3a", fg: "#d1fae5" },
    { label: "+2%", color: "#047857", fg: "#ffffff" },
    { label: "+3%", color: "#10b981", fg: "#031a12" },
];

const LIGHT_LEGEND_STEPS = [
    { label: "-3%", color: "#e11d48", fg: "#ffffff" },
    { label: "-2%", color: "#f43f5e", fg: "#ffffff" },
    { label: "-1%", color: "#fda4af", fg: "#881337" },
    { label: "0%", color: "#cbd5e1", fg: "#0f172a" },
    { label: "+1%", color: "#6ee7b7", fg: "#064e3b" },
    { label: "+2%", color: "#059669", fg: "#ffffff" },
    { label: "+3%", color: "#047857", fg: "#ffffff" },
];

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function lerpRgb(
    c1: [number, number, number],
    c2: [number, number, number],
    t: number
): string {
    const clamped = Math.max(0, Math.min(1, t));
    const r = Math.round(lerp(c1[0], c2[0], clamped));
    const g = Math.round(lerp(c1[1], c2[1], clamped));
    const b = Math.round(lerp(c1[2], c2[2], clamped));
    return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Adaptive diverging heatmap palette for Dark ("Obsidian Desk") & Light ("Swiss Paper") modes.
 * Returns high-contrast foreground colors so every tile stays crisp and bold.
 */
function getPerformanceTileColors(
    changePct: number,
    isDark: boolean
): TileColors {
    const isExtreme = Math.abs(changePct) >= 2.2;

    if (isDark) {
        const cNeg3: [number, number, number] = [225, 29, 72]; // #e11d48
        const cNeg1_5: [number, number, number] = [136, 19, 55]; // #881337
        const cZero: [number, number, number] = [30, 37, 51]; // #1e2533
        const cPos1_5: [number, number, number] = [6, 95, 70]; // #065f46
        const cPos3: [number, number, number] = [16, 185, 129]; // #10b981

        let bg = "rgb(30, 37, 51)";
        if (changePct <= -3) bg = "rgb(225, 29, 72)";
        else if (changePct < -1.5)
            bg = lerpRgb(cNeg3, cNeg1_5, (changePct + 3) / 1.5);
        else if (changePct < 0)
            bg = lerpRgb(cNeg1_5, cZero, (changePct + 1.5) / 1.5);
        else if (changePct === 0) bg = "rgb(30, 37, 51)";
        else if (changePct <= 1.5) bg = lerpRgb(cZero, cPos1_5, changePct / 1.5);
        else if (changePct < 3)
            bg = lerpRgb(cPos1_5, cPos3, (changePct - 1.5) / 1.5);
        else bg = "rgb(16, 185, 129)";

        const strongBull = changePct >= 2.55;
        return {
            bg,
            fg: strongBull ? "#031a12" : "#ffffff",
            mutedFg: strongBull ? "rgba(3,26,18,0.78)" : "rgba(255,255,255,0.82)",
            accent:
                changePct >= 0
                    ? "rgba(110, 231, 183, 0.7)"
                    : "rgba(253, 164, 175, 0.7)",
            isExtreme,
        };
    }

    // Light Mode ("Swiss Paper") — saturated jewel tones for strong movers, crisp tinted slate near 0%
    const cNeg3: [number, number, number] = [190, 18, 60]; // #be123c
    const cNeg1_5: [number, number, number] = [244, 63, 94]; // #f43f5e
    const cNegMild: [number, number, number] = [254, 205, 211]; // #fecdd3
    const cZero: [number, number, number] = [215, 223, 234]; // #d7dfea
    const cPosMild: [number, number, number] = [167, 243, 208]; // #a7f3d0
    const cPos1_5: [number, number, number] = [5, 150, 105]; // #059669
    const cPos3: [number, number, number] = [4, 120, 87]; // #047857

    let bg = "rgb(215, 223, 234)";
    let useDarkText = true;

    if (changePct <= -3) {
        bg = "rgb(190, 18, 60)";
        useDarkText = false;
    } else if (changePct < -1.5) {
        bg = lerpRgb(cNeg3, cNeg1_5, (changePct + 3) / 1.5);
        useDarkText = false;
    } else if (changePct < -0.55) {
        bg = lerpRgb(cNeg1_5, cNegMild, (changePct + 1.5) / 0.95);
        useDarkText = changePct > -1.05;
    } else if (changePct < 0) {
        bg = lerpRgb(cNegMild, cZero, (changePct + 0.55) / 0.55);
        useDarkText = true;
    } else if (changePct === 0) {
        bg = "rgb(215, 223, 234)";
        useDarkText = true;
    } else if (changePct <= 0.55) {
        bg = lerpRgb(cZero, cPosMild, changePct / 0.55);
        useDarkText = true;
    } else if (changePct <= 1.5) {
        bg = lerpRgb(cPosMild, cPos1_5, (changePct - 0.55) / 0.95);
        useDarkText = changePct < 1.05;
    } else if (changePct < 3) {
        bg = lerpRgb(cPos1_5, cPos3, (changePct - 1.5) / 1.5);
        useDarkText = false;
    } else {
        bg = "rgb(4, 120, 87)";
        useDarkText = false;
    }

    return {
        bg,
        fg: useDarkText ? "#0a0f1a" : "#ffffff",
        mutedFg: useDarkText ? "rgba(10,15,26,0.72)" : "rgba(255,255,255,0.84)",
        accent:
            changePct >= 0
                ? useDarkText
                    ? "rgba(4, 120, 87, 0.55)"
                    : "rgba(167, 243, 208, 0.75)"
                : useDarkText
                  ? "rgba(190, 18, 60, 0.55)"
                  : "rgba(254, 205, 211, 0.75)",
        isExtreme,
    };
}

function getRvolTileColors(
    rvol: number,
    changePct: number,
    isDark: boolean
): TileColors {
    const intensity = Math.max(0, Math.min(1, (rvol - 0.5) / 2.0));
    const cBase: [number, number, number] = isDark ? [28, 35, 48] : [220, 227, 237];
    const cBull: [number, number, number] = isDark ? [16, 185, 129] : [5, 150, 105];
    const cBear: [number, number, number] = isDark ? [225, 29, 72] : [225, 29, 72];
    const bg = lerpRgb(cBase, changePct >= 0 ? cBull : cBear, intensity);
    const useDarkText = !isDark && intensity < 0.45;
    return {
        bg,
        fg: useDarkText ? "#0a0f1a" : "#ffffff",
        mutedFg: useDarkText ? "rgba(10,15,26,0.72)" : "rgba(255,255,255,0.82)",
        accent:
            changePct >= 0
                ? "rgba(16, 185, 129, 0.7)"
                : "rgba(244, 63, 94, 0.7)",
        isExtreme: rvol >= 1.8,
    };
}

function getStockSizeMetric(
    stock: HeatmapStockItem,
    sizeBy: HeatmapSizeBy
): number {
    switch (sizeBy) {
        case "marketCap":
            return Math.max(1, stock.marketCap);
        case "turnover":
            return Math.max(1, stock.turnover);
        case "volume":
            return Math.max(1, stock.volume);
        case "rvol":
            return Math.max(0.1, stock.rvol);
    }
}

function quotesToHeatmapStocks(
    quotes: Iterable<YahooQuoteSnapshot>
): HeatmapStockItem[] {
    const out: HeatmapStockItem[] = [];
    for (const q of quotes) {
        if (!q.price || q.price <= 0) continue;
        const baseCap = NSE_MARKET_CAP_CR[q.symbol] ?? 50_000;
        const capRatio = q.previousClose > 0 ? q.price / q.previousClose : 1;
        const marketCap = Math.round(baseCap * capRatio);
        const turnover = Math.max(1, (q.price * Math.max(0, q.dayVolume)) / 1e7);
        const rvol = q.dayVolume / Math.max(1, q.avgVolume20d);

        out.push({
            id: q.yahooSymbol,
            symbol: q.symbol,
            name: `${q.sectorName} · NSE`,
            sectorId: q.sectorId,
            sectorName: q.sectorName,
            price: q.price,
            changePercent: q.changePercent,
            marketCap,
            volume: q.dayVolume,
            avgVolume: q.avgVolume20d,
            turnover,
            rvol,
            badgeColor: getSectorBadgeColor(q.sectorId),
        });
    }
    return out;
}

const inFmt = new Intl.NumberFormat("en-IN");
const usFmt = new Intl.NumberFormat("en-US");

function formatCompactNumber(val: number, isNse: boolean): string {
    const fmt = isNse ? inFmt : usFmt;
    if (val >= 1e7) return `${(val / 1e7).toFixed(2)} Cr`;
    if (val >= 1e5 && isNse) return `${(val / 1e5).toFixed(2)} L`;
    if (val >= 1e6 && !isNse) return `${(val / 1e6).toFixed(2)}M`;
    return fmt.format(Math.round(val));
}

const SIZE_OPTIONS: Array<{ value: HeatmapSizeBy; label: string }> = [
    { value: "marketCap", label: "Market Cap" },
    { value: "turnover", label: "Turnover (V×P)" },
    { value: "volume", label: "Day Volume" },
    { value: "rvol", label: "Rel. Volume" },
];

const COLOR_OPTIONS: Array<{ value: HeatmapColorBy; label: string }> = [
    { value: "performance", label: "Price Change %" },
    { value: "rvol", label: "RVOL Intensity" },
];

/* -------------------------------------------------------------------------- */
/*                         Main Heatmap Component                             */
/* -------------------------------------------------------------------------- */

export default function TradingViewHeatmap() {
    const searchParams = useSearchParams();
    const initialSectorParam = searchParams.get("sector");
    const { isDark } = useTheme();

    const rootRef = useRef<HTMLDivElement | null>(null);
    const canvasBoxRef = useRef<HTMLDivElement | null>(null);

    const [bounds, setBounds] = useState({ width: 1200, height: 620 });
    const [universe, setUniverse] = useState<HeatmapUniverse>("nse-live");
    const [sizeBy, setSizeBy] = useState<HeatmapSizeBy>("marketCap");
    const [colorBy, setColorBy] = useState<HeatmapColorBy>("performance");
    const [groupBy, setGroupBy] = useState<HeatmapGroupBy>("sector");
    const [zoomedSectorId, setZoomedSectorId] = useState<string | null>(
        initialSectorParam
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [openMenu, setOpenMenu] = useState<"size" | "color" | null>(null);
    const [hoveredTile, setHoveredTile] = useState<HoveredTileState | null>(null);

    // Live Yahoo Finance state
    const [wsStatus, setWsStatus] = useState<WsStatus>("loading");
    const [tickCount, setTickCount] = useState(0);
    const [nseStocks, setNseStocks] = useState<HeatmapStockItem[]>([]);

    const quotesMapRef = useRef<Map<string, YahooQuoteSnapshot>>(new Map());
    const pendingDirtyRef = useRef(false);
    const tickCountRef = useRef(0);
    const wsRef = useRef<WebSocket | null>(null);

    // Measure treemap container dynamically via ResizeObserver
    useEffect(() => {
        const el = canvasBoxRef.current;
        if (!el) return;

        const updateSize = () => {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                setBounds({
                    width: Math.floor(rect.width),
                    height: Math.floor(rect.height),
                });
            }
        };

        updateSize();
        const ro = new ResizeObserver(updateSize);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // Close menus on outside click or Escape key
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpenMenu(null);
                setZoomedSectorId(null);
            }
        };
        const onDocClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target?.closest("[data-qm-dropdown]")) {
                setOpenMenu(null);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        document.addEventListener("mousedown", onDocClick);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("mousedown", onDocClick);
        };
    }, []);

    // Fetch initial Yahoo NSE quotes + subscribe to wss://streamer.finance.yahoo.com
    useEffect(() => {
        if (universe !== "nse-live") {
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

                    const entry = NSE_UNIVERSE_BY_YAHOO.get(decoded.id);
                    if (!entry) return;

                    const prev = quotesMapRef.current.get(decoded.id);
                    const prevClose =
                        decoded.previousClose ?? prev?.previousClose ?? decoded.price;
                    const changePct =
                        decoded.changePercent ??
                        (prevClose > 0
                            ? ((decoded.price - prevClose) / prevClose) * 100
                            : prev?.changePercent ?? 0);

                    quotesMapRef.current.set(decoded.id, {
                        yahooSymbol: decoded.id,
                        symbol: entry.symbol,
                        sectorId: entry.sectorId,
                        sectorName: entry.sectorName,
                        price: decoded.price,
                        previousClose: prevClose,
                        change: decoded.change ?? decoded.price - prevClose,
                        changePercent: changePct,
                        dayVolume: decoded.dayVolume ?? prev?.dayVolume ?? 0,
                        avgVolume20d:
                            prev?.avgVolume20d ?? Math.max(1, decoded.dayVolume ?? 1),
                        liveBuyCr: prev?.liveBuyCr ?? 0,
                        liveSellCr: prev?.liveSellCr ?? 0,
                        lastUpdatedMs: Date.now(),
                    });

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

        async function initYahooStream() {
            setWsStatus("loading");
            try {
                const res = await fetch("/api/yahoo-flow", { cache: "no-store" });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const payload = (await res.json()) as SnapshotApiResponse;
                if (!payload.ok || payload.quotes.length === 0) {
                    throw new Error("No quotes returned");
                }
                if (cancelled) return;

                const map = new Map<string, YahooQuoteSnapshot>();
                for (const q of payload.quotes) map.set(q.yahooSymbol, q);
                quotesMapRef.current = map;
                setNseStocks(quotesToHeatmapStocks(map.values()));

                connectWebSocket();

                flushTimer = setInterval(() => {
                    if (pendingDirtyRef.current) {
                        pendingDirtyRef.current = false;
                        setNseStocks(quotesToHeatmapStocks(quotesMapRef.current.values()));
                        setTickCount(tickCountRef.current);
                    }
                }, 1000);

                syncTimer = setInterval(() => {
                    void (async () => {
                        try {
                            const syncRes = await fetch("/api/yahoo-flow", {
                                cache: "no-store",
                            });
                            if (!syncRes.ok || cancelled) return;
                            const syncPayload = (await syncRes.json()) as SnapshotApiResponse;
                            if (!syncPayload.ok) return;
                            for (const q of syncPayload.quotes) {
                                quotesMapRef.current.set(q.yahooSymbol, q);
                            }
                            setNseStocks(quotesToHeatmapStocks(quotesMapRef.current.values()));
                        } catch {
                            // Keep WebSocket stream active
                        }
                    })();
                }, 30_000);
            } catch {
                if (!cancelled) setWsStatus("error");
            }
        }

        initYahooStream();

        return () => {
            cancelled = true;
            if (flushTimer) clearInterval(flushTimer);
            if (syncTimer) clearInterval(syncTimer);
            if (reconnectTimer) clearTimeout(reconnectTimer);
            wsRef.current?.close();
            wsRef.current = null;
        };
    }, [universe]);

    const isNse = universe === "nse-live";

    const activeStocks = useMemo(() => {
        if (universe === "sp500-demo") return SP500_HEATMAP_SAMPLE;
        return nseStocks.length > 0 ? nseStocks : [];
    }, [universe, nseStocks]);

    // Live breadth & movers telemetry strip
    const breadthStats = useMemo(() => {
        if (activeStocks.length === 0) {
            return {
                advancers: 0,
                decliners: 0,
                advPct: 50,
                avgChange: 0,
                topGainer: null as HeatmapStockItem | null,
                topLoser: null as HeatmapStockItem | null,
            };
        }

        let advancers = 0;
        let sumPct = 0;
        let topGainer = activeStocks[0];
        let topLoser = activeStocks[0];

        for (const s of activeStocks) {
            if (s.changePercent >= 0) advancers += 1;
            sumPct += s.changePercent;
            if (s.changePercent > topGainer.changePercent) topGainer = s;
            if (s.changePercent < topLoser.changePercent) topLoser = s;
        }

        const decliners = activeStocks.length - advancers;
        const advPct = Math.round((advancers / activeStocks.length) * 100);

        return {
            advancers,
            decliners,
            advPct,
            avgChange: sumPct / activeStocks.length,
            topGainer,
            topLoser,
        };
    }, [activeStocks]);

    const normalizedSearch = searchQuery.trim().toUpperCase();

    // Compute nested squarified treemap layout with architectural gutters
    const treemapLayout = useMemo(() => {
        const pad = 6;
        const outerBounds = {
            x: pad,
            y: pad,
            width: Math.max(10, bounds.width - pad * 2),
            height: Math.max(10, bounds.height - pad * 2),
        };

        if (activeStocks.length === 0) {
            return { sectorBoxes: [], flatTiles: [] };
        }

        // Flat layout when Group = "none" OR zoomed into a specific sector
        if (groupBy === "none" || zoomedSectorId) {
            const filtered = zoomedSectorId
                ? activeStocks.filter((s) => s.sectorId === zoomedSectorId)
                : activeStocks;

            const stockInputs: StockTreemapInput[] = filtered.map((s) => ({
                id: s.id,
                value: getStockSizeMetric(s, sizeBy),
                stock: s,
            }));

            const nodes = computeSquarifiedTreemap(stockInputs, outerBounds);
            return { sectorBoxes: [], flatTiles: nodes };
        }

        // Grouped layout: Outer treemap of sectors -> Inner treemap of stocks
        const bySector = new Map<
            string,
            {
                sectorName: string;
                stocks: HeatmapStockItem[];
                totalValue: number;
                weightedChange: number;
            }
        >();

        for (const s of activeStocks) {
            const val = getStockSizeMetric(s, sizeBy);
            const entry = bySector.get(s.sectorId);
            if (entry) {
                entry.stocks.push(s);
                entry.totalValue += val;
                entry.weightedChange += s.changePercent * val;
            } else {
                bySector.set(s.sectorId, {
                    sectorName: s.sectorName,
                    stocks: [s],
                    totalValue: val,
                    weightedChange: s.changePercent * val,
                });
            }
        }

        const sectorInputs: SectorTreemapInput[] = Array.from(
            bySector.entries()
        ).map(([sectorId, group]) => ({
            id: sectorId,
            value: group.totalValue,
            sectorId,
            sectorName: group.sectorName,
            stocks: group.stocks,
        }));

        const outerNodes = computeSquarifiedTreemap(sectorInputs, outerBounds);
        const headerH = 24;
        const boxGap = 3;

        const sectorBoxes = outerNodes.map((secNode) => {
            const boxW = Math.max(8, secNode.width - boxGap);
            const boxH = Math.max(8, secNode.height - boxGap);
            const innerBounds = {
                x: 3,
                y: headerH + 2,
                width: Math.max(4, boxW - 6),
                height: Math.max(4, boxH - headerH - 5),
            };

            const stockInputs: StockTreemapInput[] = secNode.data.stocks.map((s) => ({
                id: s.id,
                value: getStockSizeMetric(s, sizeBy),
                stock: s,
            }));

            const innerTiles = computeSquarifiedTreemap(stockInputs, innerBounds);
            const secGroup = bySector.get(secNode.data.sectorId);
            const avgSectorPct = secGroup
                ? secGroup.weightedChange / Math.max(1, secGroup.totalValue)
                : 0;

            return {
                sectorId: secNode.data.sectorId,
                sectorName: secNode.data.sectorName,
                stockCount: secNode.data.stocks.length,
                avgSectorPct,
                x: secNode.x,
                y: secNode.y,
                width: boxW,
                height: boxH,
                tiles: innerTiles,
            };
        });

        return { sectorBoxes, flatTiles: [] };
    }, [activeStocks, bounds, groupBy, sizeBy, zoomedSectorId]);

    const zoomedSectorName = useMemo(() => {
        if (!zoomedSectorId) return null;
        return (
            activeStocks.find((s) => s.sectorId === zoomedSectorId)?.sectorName ??
            zoomedSectorId
        );
    }, [activeStocks, zoomedSectorId]);

    const toggleFullscreen = useCallback(() => {
        const el = rootRef.current;
        if (!el) return;
        if (!document.fullscreenElement) {
            void el.requestFullscreen?.();
        } else {
            void document.exitFullscreen?.();
        }
    }, []);

    const legendSteps = isDark ? DARK_LEGEND_STEPS : LIGHT_LEGEND_STEPS;

    const renderTile = (
        stock: HeatmapStockItem,
        x: number,
        y: number,
        width: number,
        height: number
    ) => {
        const tileColors =
            colorBy === "performance"
                ? getPerformanceTileColors(stock.changePercent, isDark)
                : getRvolTileColors(stock.rvol, stock.changePercent, isDark);

        const isMatch =
            !normalizedSearch ||
            stock.symbol.includes(normalizedSearch) ||
            stock.sectorName.toUpperCase().includes(normalizedSearch);

        const gap = width >= 28 && height >= 28 ? 2.5 : 1;
        const tileW = Math.max(2, width - gap);
        const tileH = Math.max(2, height - gap);

        const showTag = tileW >= 82 && tileH >= 68;
        const showTicker = tileW >= 32 && tileH >= 18;
        const showPct = tileW >= 46 && tileH >= 34;
        const showPrice = tileW >= 96 && tileH >= 92;

        const minDim = Math.min(tileW, tileH);
        const tickerFont = Math.max(10, Math.min(25, Math.round(minDim * 0.16)));
        const pctFont = Math.max(9.5, Math.min(16, Math.round(tickerFont * 0.74)));

        const isUp = stock.changePercent >= 0;
        const sign = isUp ? "+" : "";
        const pctLabel = `${sign}${stock.changePercent.toFixed(2)}%`;

        return (
            <div
                key={stock.id}
                role="button"
                tabIndex={0}
                onMouseMove={(e) => {
                    const box = canvasBoxRef.current;
                    if (!box) return;
                    const rect = box.getBoundingClientRect();
                    setHoveredTile({
                        stock,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                        containerW: rect.width,
                        containerH: rect.height,
                    });
                }}
                onMouseLeave={() => setHoveredTile(null)}
                onClick={() => {
                    if (groupBy === "sector" && !zoomedSectorId) {
                        setZoomedSectorId(stock.sectorId);
                    }
                }}
                style={{
                    left: x + gap * 0.5,
                    top: y + gap * 0.5,
                    width: tileW,
                    height: tileH,
                    backgroundColor: tileColors.bg,
                    color: tileColors.fg,
                    opacity: isMatch ? 1 : 0.18,
                    backgroundImage: tileColors.isExtreme
                        ? "repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 7px)"
                        : undefined,
                }}
                className="group absolute flex flex-col items-center justify-center overflow-hidden rounded-[6px] px-1.5 text-center select-none shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[transform,filter,opacity,box-shadow] duration-150 hover:z-20 hover:brightness-110 hover:ring-2 hover:ring-slate-950/75 dark:hover:ring-white/90"
            >
                {/* Top specular accent bar for strong movers */}
                {tileColors.isExtreme && tileW >= 36 && (
                    <span
                        style={{ backgroundColor: tileColors.accent }}
                        className="absolute inset-x-0 top-0 h-[2.5px]"
                        aria-hidden="true"
                    />
                )}

                {/* Sharp Monogram + Sector Stamp instead of generic circle */}
                {showTag && (
                    <div
                        style={{
                            borderColor: tileColors.mutedFg,
                            color: tileColors.fg,
                        }}
                        className="mb-1 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider backdrop-blur-[2px]"
                    >
                        <span
                            style={{ backgroundColor: stock.badgeColor }}
                            className="h-1.5 w-1.5 rounded-[2px]"
                        />
                        <span>{isUp ? "▲" : "▼"}</span>
                        <span>{stock.rvol.toFixed(1)}x</span>
                    </div>
                )}

                {showTicker && (
                    <span
                        style={{ fontSize: tickerFont, lineHeight: 1.08 }}
                        className="font-display max-w-full truncate font-extrabold tracking-tight"
                    >
                        {stock.symbol}
                    </span>
                )}

                {showPct && (
                    <span
                        style={{ fontSize: pctFont, lineHeight: 1.2 }}
                        className="font-mono max-w-full truncate font-extrabold tabular-nums"
                    >
                        {pctLabel}
                    </span>
                )}

                {showPrice && (
                    <span
                        style={{ color: tileColors.mutedFg }}
                        className="mt-0.5 font-mono text-[10.5px] font-bold tabular-nums"
                    >
                        {isNse ? "₹" : "$"}
                        {stock.price.toFixed(2)}
                    </span>
                )}
            </div>
        );
    };

    return (
        <div
            ref={rootRef}
            className="flex h-[calc(100vh-88px)] min-h-[650px] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-950 shadow-lg dark:border-[#222a3a] dark:bg-[#0b0e14] dark:text-[#e6edf7]"
        >
            {/* Top Market Breadth & Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-slate-50/90 px-4 py-2.5 dark:border-[#1e2636] dark:bg-[#0f131c]">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500" />
                        <span className="font-display text-sm font-extrabold tracking-tight text-slate-950 dark:text-white">
                            QUANT PULSE MATRIX
                        </span>
                    </div>

                    {/* Breadth Progress Pill */}
                    {activeStocks.length > 0 && (
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-[#252f42] dark:bg-[#141925]">
                            <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                                {breadthStats.advancers}▲
                            </span>
                            <div className="flex h-2 w-20 overflow-hidden rounded-full bg-rose-500/30">
                                <div
                                    style={{ width: `${breadthStats.advPct}%` }}
                                    className="h-full bg-emerald-600 dark:bg-emerald-400"
                                />
                            </div>
                            <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">
                                {breadthStats.decliners}▼
                            </span>
                            <span className="hidden border-l border-slate-200 pl-2 font-mono text-[11px] font-bold text-slate-600 sm:inline dark:border-[#273247] dark:text-slate-300">
                                AVG {breadthStats.avgChange >= 0 ? "+" : ""}
                                {breadthStats.avgChange.toFixed(2)}%
                            </span>
                        </div>
                    )}

                    {/* Top Gainer & Loser Quick Jump */}
                    {breadthStats.topGainer && breadthStats.topLoser && (
                        <div className="hidden items-center gap-2 xl:flex">
                            <button
                                type="button"
                                onClick={() => setSearchQuery(breadthStats.topGainer!.symbol)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-extrabold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                            >
                                <span>TOP</span>
                                <span>{breadthStats.topGainer.symbol}</span>
                                <span>+{breadthStats.topGainer.changePercent.toFixed(2)}%</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSearchQuery(breadthStats.topLoser!.symbol)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-extrabold text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                            >
                                <span>LOW</span>
                                <span>{breadthStats.topLoser.symbol}</span>
                                <span>{breadthStats.topLoser.changePercent.toFixed(2)}%</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Color Legend Scale */}
                <div className="hidden items-center gap-2 md:flex">
                    <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Intensity
                    </span>
                    <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 shadow-2xs dark:border-[#273145]">
                        {legendSteps.map((step) => (
                            <div
                                key={step.label}
                                style={{ backgroundColor: step.color, color: step.fg }}
                                className="px-2 py-0.5 font-mono text-[10.5px] font-extrabold tabular-nums"
                            >
                                {step.label}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Command Control Deck */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs dark:border-[#1e2636] dark:bg-[#0b0e14]">
                <div className="flex flex-wrap items-center gap-2">
                    {/* Universe Switcher */}
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]">
                        <button
                            type="button"
                            onClick={() => {
                                setUniverse("nse-live");
                                setZoomedSectorId(null);
                            }}
                            className={`rounded-lg px-3 py-1 text-xs font-extrabold transition-all ${
                                universe === "nse-live"
                                    ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            NSE 45 (LIVE)
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setUniverse("sp500-demo");
                                setZoomedSectorId(null);
                            }}
                            className={`rounded-lg px-3 py-1 text-xs font-extrabold transition-all ${
                                universe === "sp500-demo"
                                    ? "bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            S&amp;P 500
                        </button>
                    </div>

                    {/* Size By Dropdown */}
                    <div className="relative" data-qm-dropdown>
                        <button
                            type="button"
                            onClick={() =>
                                setOpenMenu((m) => (m === "size" ? null : "size"))
                            }
                            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                                openMenu === "size"
                                    ? "border-slate-400 bg-slate-100 text-slate-950 dark:border-emerald-500/50 dark:bg-[#1a2232] dark:text-white"
                                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#242e42] dark:bg-[#131822] dark:text-slate-200 dark:hover:bg-[#1a2232]"
                            }`}
                        >
                            <span className="text-slate-500 dark:text-slate-400">Size:</span>
                            <span className="font-extrabold">
                                {SIZE_OPTIONS.find((o) => o.value === sizeBy)?.label}
                            </span>
                            <span className="text-[10px] text-slate-400">▾</span>
                        </button>

                        {openMenu === "size" && (
                            <div className="absolute left-0 top-full z-30 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-[#2a3449] dark:bg-[#131924]">
                                <div className="px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Block Area Metric
                                </div>
                                {SIZE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                            setSizeBy(opt.value);
                                            setOpenMenu(null);
                                        }}
                                        className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                                            sizeBy === opt.value
                                                ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                : "text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1d2536]"
                                        }`}
                                    >
                                        <span>{opt.label}</span>
                                        {sizeBy === opt.value && <span>✓</span>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Color By Dropdown */}
                    <div className="relative" data-qm-dropdown>
                        <button
                            type="button"
                            onClick={() =>
                                setOpenMenu((m) => (m === "color" ? null : "color"))
                            }
                            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                                openMenu === "color"
                                    ? "border-slate-400 bg-slate-100 text-slate-950 dark:border-emerald-500/50 dark:bg-[#1a2232] dark:text-white"
                                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#242e42] dark:bg-[#131822] dark:text-slate-200 dark:hover:bg-[#1a2232]"
                            }`}
                        >
                            <span className="h-2.5 w-2.5 rounded-[3px] bg-gradient-to-br from-rose-500 via-slate-500 to-emerald-500" />
                            <span className="font-extrabold">
                                {COLOR_OPTIONS.find((o) => o.value === colorBy)?.label}
                            </span>
                            <span className="text-[10px] text-slate-400">▾</span>
                        </button>

                        {openMenu === "color" && (
                            <div className="absolute left-0 top-full z-30 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-[#2a3449] dark:bg-[#131924]">
                                <div className="px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Color Encoding
                                </div>
                                {COLOR_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                            setColorBy(opt.value);
                                            setOpenMenu(null);
                                        }}
                                        className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                                            colorBy === opt.value
                                                ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950"
                                                : "text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1d2536]"
                                        }`}
                                    >
                                        <span>{opt.label}</span>
                                        {colorBy === opt.value && <span>✓</span>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Group By Toggle */}
                    <button
                        type="button"
                        onClick={() => {
                            setGroupBy((g) => (g === "sector" ? "none" : "sector"));
                            setZoomedSectorId(null);
                        }}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-[#242e42] dark:bg-[#131822] dark:text-slate-200 dark:hover:bg-[#1a2232]"
                    >
                        <span className="text-slate-500 dark:text-slate-400">Layout:</span>
                        <span className="font-extrabold">
                            {groupBy === "sector" ? "By Sector" : "Flat Grid"}
                        </span>
                    </button>

                    {/* Ticker Search Filter */}
                    <div className="relative flex items-center">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search ticker..."
                            className="h-8 w-32 rounded-lg border border-slate-200 bg-slate-50 px-2.5 pr-7 font-mono text-xs font-bold text-slate-950 placeholder-slate-400 outline-none focus:border-emerald-600 focus:bg-white sm:w-40 dark:border-[#242e42] dark:bg-[#131822] dark:text-white dark:placeholder-slate-500 dark:focus:border-emerald-500"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear ticker search"
                                className="absolute right-2 text-xs font-extrabold text-slate-400 hover:text-slate-800 dark:hover:text-white"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {/* Sector Zoom Breadcrumb */}
                    {zoomedSectorName && (
                        <button
                            type="button"
                            onClick={() => setZoomedSectorId(null)}
                            className="flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                        >
                            <span>All Sectors</span>
                            <span>›</span>
                            <span>{zoomedSectorName}</span>
                            <span className="ml-0.5 text-[10px]">✕</span>
                        </button>
                    )}
                </div>

                {/* Right Side: Live Status + Money Flow Link + Fullscreen */}
                <div className="flex flex-wrap items-center gap-2">
                    {universe === "nse-live" && (
                        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:border-[#242e42] dark:bg-[#131822] dark:text-slate-300">
                            <span
                                className={`h-2 w-2 rounded-full ${
                                    wsStatus === "connected"
                                        ? "bg-emerald-500 animate-pulse"
                                        : wsStatus === "loading" || wsStatus === "connecting"
                                          ? "bg-amber-500 animate-pulse"
                                          : "bg-rose-500"
                                }`}
                            />
                            <span>
                                {wsStatus === "connected"
                                    ? `LIVE WS · ${tickCount} TICKS`
                                    : wsStatus === "loading"
                                      ? "LOADING NSE..."
                                      : wsStatus === "connecting"
                                        ? "CONNECTING WS..."
                                        : "OFFLINE / SNAPSHOT"}
                            </span>
                        </div>
                    )}

                    <Link
                        href="/money-flow"
                        className="rounded-lg border border-slate-200 bg-slate-950 px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-slate-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                    >
                        Money Flow →
                    </Link>

                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        title="Toggle fullscreen"
                        aria-label="Toggle fullscreen"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-extrabold text-slate-700 transition-colors hover:bg-slate-100 dark:border-[#242e42] dark:bg-[#131822] dark:text-slate-300 dark:hover:text-white"
                    >
                        ⛶
                    </button>
                </div>
            </div>

            {/* Treemap Canvas Area */}
            <div
                ref={canvasBoxRef}
                className="relative flex-1 overflow-hidden bg-[#e7ecf3] dark:bg-[#07090d]"
            >
                {universe === "nse-live" && activeStocks.length === 0 && (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-400">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                        <span>
                            {wsStatus === "error"
                                ? "Could not reach Yahoo Finance. Switch to S&P 500 demo or refresh."
                                : "Fetching live NSE heatmap from Yahoo Finance..."}
                        </span>
                    </div>
                )}

                {/* Grouped Sector Architectural Containers */}
                {treemapLayout.sectorBoxes.map((box) => {
                    const secPositive = box.avgSectorPct >= 0;
                    return (
                        <div
                            key={box.sectorId}
                            style={{
                                left: box.x,
                                top: box.y,
                                width: box.width,
                                height: box.height,
                            }}
                            className="absolute overflow-hidden rounded-lg border border-slate-300/80 bg-white/80 shadow-2xs dark:border-[#1e2636] dark:bg-[#0d1118]"
                        >
                            {box.width >= 60 && box.height >= 40 && (
                                <button
                                    type="button"
                                    onClick={() => setZoomedSectorId(box.sectorId)}
                                    className="flex h-[24px] w-full items-center justify-between gap-1 border-b border-slate-200/80 bg-slate-100/90 px-2 text-left transition-colors hover:bg-slate-200/80 dark:border-[#1b2230] dark:bg-[#131823] dark:hover:bg-[#1b2231]"
                                >
                                    <span className="truncate text-[10.5px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                                        {box.sectorName}
                                    </span>
                                    <span className="flex shrink-0 items-center gap-1">
                                        {box.width >= 118 && (
                                            <span
                                                className={`rounded px-1 py-0.2 font-mono text-[9.5px] font-extrabold tabular-nums ${
                                                    secPositive
                                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                                        : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                                                }`}
                                            >
                                                {secPositive ? "+" : ""}
                                                {box.avgSectorPct.toFixed(1)}%
                                            </span>
                                        )}
                                        <span className="text-[11px] font-bold text-slate-400">
                                            ›
                                        </span>
                                    </span>
                                </button>
                            )}

                            {box.tiles.map((node) =>
                                renderTile(
                                    node.data.stock,
                                    node.x,
                                    node.y,
                                    node.width,
                                    node.height
                                )
                            )}
                        </div>
                    );
                })}

                {/* Flat / Sector-Zoomed Tiles */}
                {treemapLayout.flatTiles.map((node) =>
                    renderTile(node.data.stock, node.x, node.y, node.width, node.height)
                )}

                {/* Quant HUD Hover Tooltip */}
                {hoveredTile && (
                    <div
                        className="pointer-events-none absolute z-30 w-64 rounded-xl border border-slate-200 bg-white/95 p-3.5 text-xs text-slate-900 shadow-2xl backdrop-blur-md dark:border-[#2e3950] dark:bg-[#111622]/95 dark:text-slate-100"
                        style={{
                            left: Math.min(
                                Math.max(10, hoveredTile.x + 14),
                                Math.max(10, hoveredTile.containerW - 268)
                            ),
                            top: Math.min(
                                Math.max(10, hoveredTile.y + 14),
                                Math.max(10, hoveredTile.containerH - 190)
                            ),
                        }}
                    >
                        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-[#232c3f]">
                            <div className="flex items-center gap-2">
                                <span
                                    style={{ backgroundColor: hoveredTile.stock.badgeColor }}
                                    className="flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[10px] font-extrabold text-white shadow-xs"
                                >
                                    {hoveredTile.stock.symbol.slice(0, 2)}
                                </span>
                                <div>
                                    <div className="font-display text-sm font-extrabold text-slate-950 dark:text-white">
                                        {hoveredTile.stock.symbol}
                                    </div>
                                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        {hoveredTile.stock.sectorName}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                                <div className="text-sm font-extrabold text-slate-950 dark:text-white">
                                    {isNse ? "₹" : "$"}
                                    {hoveredTile.stock.price.toFixed(2)}
                                </div>
                                <div
                                    className={`text-xs font-extrabold ${
                                        hoveredTile.stock.changePercent >= 0
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : "text-rose-600 dark:text-rose-400"
                                    }`}
                                >
                                    {hoveredTile.stock.changePercent >= 0 ? "+" : ""}
                                    {hoveredTile.stock.changePercent.toFixed(2)}%
                                </div>
                            </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-2 gap-y-1.5 text-[11.5px] tabular-nums">
                            <span className="font-bold text-slate-500 dark:text-slate-400">
                                Market Cap
                            </span>
                            <span className="text-right font-mono font-extrabold text-slate-950 dark:text-white">
                                {isNse
                                    ? `₹${inFmt.format(hoveredTile.stock.marketCap)} Cr`
                                    : `$${usFmt.format(hoveredTile.stock.marketCap)}B`}
                            </span>
                            <span className="font-bold text-slate-500 dark:text-slate-400">
                                Turnover
                            </span>
                            <span className="text-right font-mono font-extrabold text-slate-950 dark:text-white">
                                {isNse
                                    ? `₹${inFmt.format(Math.round(hoveredTile.stock.turnover))} Cr`
                                    : `$${usFmt.format(Math.round(hoveredTile.stock.turnover))}M`}
                            </span>
                            <span className="font-bold text-slate-500 dark:text-slate-400">
                                Volume
                            </span>
                            <span className="text-right font-mono font-extrabold text-slate-950 dark:text-white">
                                {formatCompactNumber(hoveredTile.stock.volume, isNse)}
                            </span>
                            <span className="font-bold text-slate-500 dark:text-slate-400">
                                Rel. Volume
                            </span>
                            <span className="text-right font-mono font-extrabold text-amber-600 dark:text-amber-400">
                                {hoveredTile.stock.rvol.toFixed(2)}x
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
