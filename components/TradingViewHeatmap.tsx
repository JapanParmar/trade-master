"use client";

import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import Link from "next/link";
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

/* -------------------------------------------------------------------------- */
/*                           Color & Number Helpers                           */
/* -------------------------------------------------------------------------- */

const LEGEND_STEPS = [
    { label: "-3%", color: "#f23645" },
    { label: "-2%", color: "#991f29" },
    { label: "-1%", color: "#5c282e" },
    { label: "0%", color: "#363a45" },
    { label: "1%", color: "#2c5b3b" },
    { label: "2%", color: "#1d783d" },
    { label: "3%", color: "#089950" },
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
 * TradingView diverging heatmap palette (-3% bright red -> 0% dark slate -> +3% bright green)
 */
function getPerformanceColor(changePct: number): string {
    const cNeg3: [number, number, number] = [242, 54, 69]; // #f23645
    const cNeg1_5: [number, number, number] = [140, 32, 41]; // #8c2029
    const cZero: [number, number, number] = [54, 58, 69]; // #363a45
    const cPos1_5: [number, number, number] = [33, 108, 60]; // #216c3c
    const cPos3: [number, number, number] = [8, 153, 80]; // #089950

    if (changePct <= -3) return "rgb(242, 54, 69)";
    if (changePct < -1.5) return lerpRgb(cNeg3, cNeg1_5, (changePct + 3) / 1.5);
    if (changePct < 0) return lerpRgb(cNeg1_5, cZero, (changePct + 1.5) / 1.5);
    if (changePct === 0) return "rgb(54, 58, 69)";
    if (changePct <= 1.5) return lerpRgb(cZero, cPos1_5, changePct / 1.5);
    if (changePct < 3) return lerpRgb(cPos1_5, cPos3, (changePct - 1.5) / 1.5);
    return "rgb(8, 153, 80)";
}

function getRvolColor(rvol: number, changePct: number): string {
    const intensity = Math.max(0, Math.min(1, (rvol - 0.5) / 2.0));
    const cBase: [number, number, number] = [44, 48, 59];
    const cBull: [number, number, number] = [8, 153, 80];
    const cBear: [number, number, number] = [242, 54, 69];
    return lerpRgb(cBase, changePct >= 0 ? cBull : cBear, intensity);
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
        const capRatio =
            q.previousClose > 0 ? q.price / q.previousClose : 1;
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
    { value: "marketCap", label: "Market cap" },
    { value: "turnover", label: "Volume × Price" },
    { value: "volume", label: "Volume D" },
    { value: "rvol", label: "Relative volume" },
];

const COLOR_OPTIONS: Array<{ value: HeatmapColorBy; label: string }> = [
    { value: "performance", label: "Performance D, %" },
    { value: "rvol", label: "Volume intensity" },
];

/* -------------------------------------------------------------------------- */
/*                         Main Heatmap Component                             */
/* -------------------------------------------------------------------------- */

export default function TradingViewHeatmap() {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const canvasBoxRef = useRef<HTMLDivElement | null>(null);

    const [bounds, setBounds] = useState({ width: 1200, height: 640 });
    const [universe, setUniverse] = useState<HeatmapUniverse>("nse-live");
    const [sizeBy, setSizeBy] = useState<HeatmapSizeBy>("marketCap");
    const [colorBy, setColorBy] = useState<HeatmapColorBy>("performance");
    const [groupBy, setGroupBy] = useState<HeatmapGroupBy>("sector");
    const [zoomedSectorId, setZoomedSectorId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [openMenu, setOpenMenu] = useState<"size" | "color" | "group" | null>(
        null
    );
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
            if (!target?.closest("[data-tv-dropdown]")) {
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

    // Active stock list (fallback gracefully to S&P 500 demo if NSE still loading/offline)
    const activeStocks = useMemo(() => {
        if (universe === "sp500-demo") return SP500_HEATMAP_SAMPLE;
        return nseStocks.length > 0 ? nseStocks : [];
    }, [universe, nseStocks]);

    const normalizedSearch = searchQuery.trim().toUpperCase();

    // Compute nested squarified treemap layout
    const treemapLayout = useMemo(() => {
        const pad = 2;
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
            { sectorName: string; stocks: HeatmapStockItem[]; totalValue: number }
        >();

        for (const s of activeStocks) {
            const val = getStockSizeMetric(s, sizeBy);
            const entry = bySector.get(s.sectorId);
            if (entry) {
                entry.stocks.push(s);
                entry.totalValue += val;
            } else {
                bySector.set(s.sectorId, {
                    sectorName: s.sectorName,
                    stocks: [s],
                    totalValue: val,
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
        const headerH = 20;

        const sectorBoxes = outerNodes.map((secNode) => {
            const innerBounds = {
                x: 1,
                y: headerH,
                width: Math.max(4, secNode.width - 2),
                height: Math.max(4, secNode.height - headerH - 1),
            };

            const stockInputs: StockTreemapInput[] = secNode.data.stocks.map((s) => ({
                id: s.id,
                value: getStockSizeMetric(s, sizeBy),
                stock: s,
            }));

            const innerTiles = computeSquarifiedTreemap(stockInputs, innerBounds);

            return {
                sectorId: secNode.data.sectorId,
                sectorName: secNode.data.sectorName,
                x: secNode.x,
                y: secNode.y,
                width: secNode.width,
                height: secNode.height,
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

    const renderTile = (
        stock: HeatmapStockItem,
        x: number,
        y: number,
        width: number,
        height: number
    ) => {
        const bgColor =
            colorBy === "performance"
                ? getPerformanceColor(stock.changePercent)
                : getRvolColor(stock.rvol, stock.changePercent);

        const isMatch =
            !normalizedSearch ||
            stock.symbol.includes(normalizedSearch) ||
            stock.sectorName.toUpperCase().includes(normalizedSearch);

        const showBadge = width >= 72 && height >= 70;
        const showTicker = width >= 30 && height >= 18;
        const showPct = width >= 48 && height >= 36;

        const minDim = Math.min(width, height);
        const badgeSize = Math.max(20, Math.min(44, Math.round(minDim * 0.30)));
        const tickerFont = Math.max(9, Math.min(24, Math.round(minDim * 0.145)));
        const pctFont = Math.max(9, Math.min(16, Math.round(tickerFont * 0.72)));

        const sign = stock.changePercent >= 0 ? "+" : "";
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
                }
                }
                onMouseLeave={() => setHoveredTile(null)}
                onClick={() => {
                    if (groupBy === "sector" && !zoomedSectorId) {
                        setZoomedSectorId(stock.sectorId);
                    }
                }}
                style={{
                    left: x,
                    top: y,
                    width,
                    height,
                    backgroundColor: bgColor,
                    opacity: isMatch ? 1 : 0.22,
                }}
                className="group absolute flex flex-col items-center justify-center overflow-hidden border border-[#131722] px-1 text-center select-none transition-[filter,opacity] duration-150 hover:z-10 hover:brightness-110 hover:ring-1 hover:ring-white/90"
            >
                {showBadge && (
                    <div
                        style={
                            {
                                width: badgeSize,
                                height: badgeSize,
                                backgroundColor: stock.badgeColor,
                                fontSize: Math.max(8, Math.round(badgeSize * 0.33)),
                            }
                        }
                        className="mb-1 flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight text-white shadow-sm ring-1 ring-white/25"
                    >
                        {stock.symbol.slice(0, 3)}
                    </div>
                )}

                {
                    showTicker && (
                        <span
                            style={{ fontSize: tickerFont, lineHeight: 1.12 }}
                            className="max-w-full truncate font-bold tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
                        >
                            {stock.symbol}
                        </span>
                    )
                }

                {
                    showPct && (
                        <span
                            style={{ fontSize: pctFont, lineHeight: 1.2 }}
                            className="max-w-full truncate font-medium tabular-nums text-white/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
                        >
                            {pctLabel}
                        </span>
                    )
                }
            </div>
        );
    };

    return (
        <div
            ref={rootRef}
            className="flex h-[calc(100vh-24px)] min-h-[640px] w-full flex-col overflow-hidden rounded-xl border border-[#2a2e39] bg-[#131722] text-[#d1d4dc] shadow-2xl"
        >
            {/* TradingView-style Top Toolbar */}
            < div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a2e39] bg-[#131722] px-3 py-2 text-xs" >
                <div className="flex flex-wrap items-center gap-1.5" >
                    {/* Universe Switcher */}
                    < div className="flex items-center rounded-md border border-[#2a2e39] bg-[#1e222d] p-0.5" >
                        <button
                            type="button"
                            onClick={() => {
                                setUniverse("nse-live");
                                setZoomedSectorId(null);
                            }}
                            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${universe === "nse-live"
                                ? "bg-[#2962ff] text-white"
                                : "text-[#9598a1] hover:text-white"
                                }`}
                        >
                            NSE 45(Live)
                        </button>
                        < button
                            type="button"
                            onClick={() => {
                                setUniverse("sp500-demo");
                                setZoomedSectorId(null);
                            }}
                            className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${universe === "sp500-demo"
                                ? "bg-[#2962ff] text-white"
                                : "text-[#9598a1] hover:text-white"
                                }`}
                        >
                            S & amp;P 500
                        </button>
                    </div>

                    < span className="mx-0.5 h-4 w-px bg-[#2a2e39]" aria - hidden="true" />

                    {/* Size By Dropdown */}
                    < div className="relative" data - tv - dropdown >
                    <button
                        type="button"
                        onClick={() =>
                            setOpenMenu((m) => (m === "size" ? null : "size"))
                        }
                        className={`flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium transition-colors ${openMenu === "size"
                            ? "bg-[#2a2e39] text-white"
                            : "text-[#d1d4dc] hover:bg-[#1e222d]"
                            }`}
                    >
                        <span className="text-[#787b86]" > Size: </span>
                        <span>
                            {SIZE_OPTIONS.find((o) => o.value === sizeBy)?.label}
                        </span>
                        < span className="text-[10px] text-[#787b86]" >▾</span>
                    </button>

                    {
                        openMenu === "size" && (
                            <div className="absolute left-0 top-full z-30 mt-1 w-48 rounded-md border border-[#2a2e39] bg-[#1e222d] py-1 shadow-xl" >
                                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#787b86]" >
                                    Size By
                                </div>
                                {
                                    SIZE_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => {
                                                setSizeBy(opt.value);
                                                setOpenMenu(null);
                                            }
                                            }
                                            className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition-colors ${sizeBy === opt.value
                                                ? "bg-[#2962ff] text-white"
                                                : "text-[#d1d4dc] hover:bg-[#2a2e39]"
                                                }`}
                                        >
                                            <span>{opt.label} </span>
                                        </button>
                                    ))}
                            </div>
                        )}
                </div>

                {/* Color By Dropdown */}
                <div className="relative" data - tv - dropdown >
                <button
                    type="button"
                    onClick={() =>
                        setOpenMenu((m) => (m === "color" ? null : "color"))
                    }
                    className={`flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium transition-colors ${openMenu === "color"
                        ? "bg-[#2a2e39] text-white"
                        : "text-[#d1d4dc] hover:bg-[#1e222d]"
                        }`}
                >
                    <span className="h-2.5 w-2.5 rounded-xs bg-gradient-to-br from-[#f23645] via-[#363a45] to-[#089950]" />
                    <span>
                        {COLOR_OPTIONS.find((o) => o.value === colorBy)?.label}
                    </span>
                    < span className="text-[10px] text-[#787b86]" >▾</span>
                </button>

                {
                    openMenu === "color" && (
                        <div className="absolute left-0 top-full z-30 mt-1 w-48 rounded-md border border-[#2a2e39] bg-[#1e222d] py-1 shadow-xl" >
                            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#787b86]" >
                                Color By
                            </div>
                            {
                                COLOR_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                            setColorBy(opt.value);
                                            setOpenMenu(null);
                                        }
                                        }
                                        className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition-colors ${colorBy === opt.value
                                            ? "bg-[#2962ff] text-white"
                                            : "text-[#d1d4dc] hover:bg-[#2a2e39]"
                                            }`}
                                    >
                                        <span>{opt.label} </span>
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
                className="flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium text-[#d1d4dc] transition-colors hover:bg-[#1e222d]"
            >
                <span className="text-[#787b86]" > Group: </span>
                < span > {groupBy === "sector" ? "Sector" : "Flat"}</span>
            </button>

            {/* Ticker Search Filter */}
            <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter ticker..."
                className="h-7 w-28 rounded border border-[#2a2e39] bg-[#1e222d] px-2 text-xs text-white placeholder-[#787b86] outline-none focus:border-[#2962ff] sm:w-36"
            />

            {/* Sector Zoom Breadcrumb */}
            {
                zoomedSectorName && (
                    <button
                        type="button"
                        onClick={() => setZoomedSectorId(null)
                        }
                        className="flex items-center gap-1 rounded bg-[#2962ff]/20 px-2 py-1 text-xs font-medium text-[#7aa2ff] hover:bg-[#2962ff]/30"
                    >
                        <span>All Sectors </span>
                        <span>›</span>
                        < span className="text-white" > {zoomedSectorName} </span>
                        < span className="ml-1 text-[10px]" >✕</span>
                    </button>
                )}
        </div>

{/* Right Side: Legend + Live Status + Money Flow Link */ }
    <div className="flex flex-wrap items-center gap-2.5" >
        {/* TradingView Color Scale Pills */}
        < div className="hidden items-center overflow-hidden rounded border border-[#2a2e39] md:flex" >
            {
                LEGEND_STEPS.map((step) => (
                    <div
                        key={step.label}
                        style={{ backgroundColor: step.color }}
                        className="px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums"
                    >
                        {step.label}
                    </div>
                ))}
        </div>

        {
            universe === "nse-live" && (
                <div className="flex items-center gap-1.5 rounded border border-[#2a2e39] bg-[#1e222d] px-2 py-1 text-[11px]" >
                    <span
                        className={
                            `h-2 w-2 rounded-full ${wsStatus === "connected"
                                ? "bg-emerald-400 animate-pulse"
                                : wsStatus === "loading" || wsStatus === "connecting"
                                    ? "bg-amber-400 animate-pulse"
                                    : "bg-red-400"
                            }`
                        }
                    />
                    < span className="text-[#d1d4dc]" >
                        {wsStatus === "connected"
                            ? `Live WS · ${tickCount} ticks`
                            : wsStatus === "loading"
                                ? "Loading NSE..."
                                : wsStatus === "connecting"
                                    ? "Connecting WS..."
                                    : "Snapshot / Offline"
                        }
                    </span>
                </div>
            )}

        <Link
            href="/money-flow"
            className="rounded border border-[#2a2e39] bg-[#1e222d] px-2.5 py-1 text-[11px] font-medium text-[#d1d4dc] transition-colors hover:border-[#434651] hover:text-white"
        >
            Money Flow →
        </Link>

        < button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle fullscreen"
            className="rounded border border-[#2a2e39] bg-[#1e222d] px-2 py-1 text-[11px] text-[#9598a1] hover:text-white"
        >
            ⛶
        </button>
    </div>
    </div >

        {/* Treemap Canvas Area */ }
        < div
    ref = { canvasBoxRef }
    className = "relative flex-1 overflow-hidden bg-[#131722]"
        >
        { universe === "nse-live" && activeStocks.length === 0 && (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-[#9598a1]" >
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#2962ff] border-t-transparent" />
                <span>
                    {wsStatus === "error"
                        ? "Could not reach Yahoo Finance. Switch to S&P 500 demo or refresh."
                        : "Fetching live NSE heatmap from Yahoo Finance..."}
                </span>
            </div>
        )
}

{/* Grouped Sector Boxes */ }
{
    treemapLayout.sectorBoxes.map((box) => (
        <div
            key={box.sectorId}
            style={{
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
            }}
            className="absolute overflow-hidden border border-[#131722] bg-[#131722]"
        >
            {
                box.width >= 56 && box.height >= 36 && (
                    <button
                        type="button"
                        onClick={() => setZoomedSectorId(box.sectorId)
                        }
                        className="flex h-[20px] w-full items-center gap-1 truncate bg-[#131722] px-1.5 text-left text-[11px] font-semibold text-[#d1d4dc] transition-colors hover:bg-[#1e222d] hover:text-white"
                    >
                        <span className="truncate" > {box.sectorName} </span>
                        < span className="text-[#787b86]" >›</span>
                    </button>
                )}

            {
                box.tiles.map((node) =>
                    renderTile(
                        node.data.stock,
                        node.x,
                        node.y,
                        node.width,
                        node.height
                    )
                )
            }
        </div>
    ))
}

{/* Flat / Sector-Zoomed Tiles */ }
{
    treemapLayout.flatTiles.map((node) =>
        renderTile(node.data.stock, node.x, node.y, node.width, node.height)
    )
}

{/* TradingView Hover Tooltip */ }
{
    hoveredTile && (
        <div
            className="pointer-events-none absolute z-30 w-60 rounded-lg border border-[#363a45] bg-[#1e222d]/95 p-3 text-xs text-[#d1d4dc] shadow-2xl backdrop-blur-sm"
            style={{
                left: Math.min(
                    Math.max(8, hoveredTile.x + 14),
                    Math.max(8, hoveredTile.containerW - 252)
                ),
                top: Math.min(
                    Math.max(8, hoveredTile.y + 14),
                    Math.max(8, hoveredTile.containerH - 165)
                ),
            }
            }
        >
            <div className="flex items-start justify-between gap-2 border-b border-[#2a2e39] pb-2" >
                <div className="flex items-center gap-2" >
                    <span
                        style={{ backgroundColor: hoveredTile.stock.badgeColor }}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    >
                        {hoveredTile.stock.symbol.slice(0, 2)}
                    </span>
                    < div >
                        <div className="font-bold text-white" >
                            {hoveredTile.stock.symbol}
                        </div>
                        < div className="text-[10px] text-[#787b86]" >
                            {hoveredTile.stock.sectorName}
                        </div>
                    </div>
                </div>
                < div className="text-right tabular-nums" >
                    <div className="font-semibold text-white" >
                        {isNse ? "₹" : "$"}
                        {hoveredTile.stock.price.toFixed(2)}
                    </div>
                    < div
                        className={`font-semibold ${hoveredTile.stock.changePercent >= 0
                            ? "text-[#089950]"
                            : "text-[#f23645]"
                            }`}
                    >
                        {hoveredTile.stock.changePercent >= 0 ? "+" : ""}
                        {hoveredTile.stock.changePercent.toFixed(2)}%
                    </div>
                </div>
            </div>

            < div className="mt-2 grid grid-cols-2 gap-y-1 text-[11px] tabular-nums" >
                <span className="text-[#787b86]" > Market cap </span>
                < span className="text-right text-white" >
                    {
                        isNse
                            ? `₹${inFmt.format(hoveredTile.stock.marketCap)} Cr`
                            : `$${usFmt.format(hoveredTile.stock.marketCap)}B`}
                </span>
                < span className="text-[#787b86]" > Turnover </span>
                < span className="text-right text-white" >
                    {
                        isNse
                            ? `₹${inFmt.format(Math.round(hoveredTile.stock.turnover))} Cr`
                            : `$${usFmt.format(Math.round(hoveredTile.stock.turnover))}M`}
                </span>
                < span className="text-[#787b86]" > Volume </span>
                < span className="text-right text-white" >
                    {formatCompactNumber(hoveredTile.stock.volume, isNse)}
                </span>
                < span className="text-[#787b86]" > Rel.Volume </span>
                < span className="text-right text-white" >
                    {hoveredTile.stock.rvol.toFixed(2)}x
                </span>
            </div>
        </div>
    )
}
</div >
    </div >
  );
}