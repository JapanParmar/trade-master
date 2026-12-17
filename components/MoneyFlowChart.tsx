"use client";

import React, {
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    sankey as d3Sankey,
    sankeyLinkHorizontal,
    type SankeyGraph,
    type SankeyLink,
    type SankeyNode,
} from "d3-sankey";
import { useTheme } from "@/components/ThemeProvider";
import {
    HUB_INFLOW_ID,
    HUB_OUTFLOW_ID,
    MONEY_FLOW_SAMPLE_DATA,
    type FlowDirection,
    type MoneyFlowData,
    type MoneyFlowLink,
    type SectorFlowItem,
    type StockFlowItem,
} from "@/data/moneyFlowData";

/* -------------------------------------------------------------------------- */
/*                                Public Props                                */
/* -------------------------------------------------------------------------- */

export interface MoneyFlowChartProps {
    /** Sector list displayed on the left side */
    sectors?: SectorFlowItem[];
    /** Individual stock list displayed on the right side */
    stocks?: StockFlowItem[];
    /** Explicit flow links connecting sectors, hubs, and stocks */
    links?: MoneyFlowLink[];
    /** Alternative single-object data prop (merged with defaults if omitted) */
    data?: MoneyFlowData;
    /** Override total inflow value (in ₹ Crores) shown on the right header */
    totalInflow?: number;
    /** Override total outflow value (in ₹ Crores) shown on the right header */
    totalOutflow?: number;
    /** Header title (default: "Money flow") */
    title?: string;
    /** Top-right badge label (default: "Example") */
    badgeLabel?: string;
    /** Optional live status text shown subtly beside the badge */
    statusText?: string;
    /** Optional status indicator dot color class (e.g. "bg-emerald-500") */
    statusDotClass?: string;
    /** Optional click handler for the top-right badge (e.g. toggle Example / Live) */
    onBadgeClick?: () => void;
    /** Optional extra header node (e.g. refresh button) */
    headerActions?: React.ReactNode;
    /** Bottom-right caption (default: "Example data") */
    footerNote?: string;
    /** Enable/disable requestAnimationFrame particle animation (default: true) */
    animateParticles?: boolean;
    /** Optional wrapper class name */
    className?: string;
}

/* -------------------------------------------------------------------------- */
/*                           Internal Layout Types                            */
/* -------------------------------------------------------------------------- */

interface LayoutNodeExtra {
    id: string;
    kind: "sector-in" | "sector-out" | "hub" | "stock";
    direction?: FlowDirection;
    sectorId?: string;
    stockSymbol?: string;
}

interface LayoutLinkExtra {
    id: string;
    direction: FlowDirection;
    intensity: number;
    surge: boolean;
    sectorId?: string;
    stockSymbol?: string;
}

type FlowSankeyNode = SankeyNode<LayoutNodeExtra, LayoutLinkExtra>;
type FlowSankeyLink = SankeyLink<LayoutNodeExtra, LayoutLinkExtra>;

interface PositionedSectorRow {
    sector: SectorFlowItem;
    index: number;
    centerY: number;
    inBarY: number;
    inBarWidth: number;
    outBarY: number;
    outBarWidth: number;
}

interface PositionedStockRow {
    stock: StockFlowItem;
    dotX: number;
    dotY: number;
}

interface ComputedLinkPath {
    id: string;
    sourceId: string;
    targetId: string;
    direction: FlowDirection;
    value: number;
    intensity: number;
    surge: boolean;
    sectorId?: string;
    stockSymbol?: string;
    isRightSide: boolean;
    /** Cubic Bezier endpoints used by both sankeyLinkHorizontal and particle engine */
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    /** Rendered SVG path string produced via d3-sankey's sankeyLinkHorizontal */
    pathD: string;
    /** Visual ribbon stroke width */
    strokeWidth: number;
}

type HoverTarget =
    | { type: "sector"; sectorId: string }
    | { type: "stock"; symbol: string; sectorId?: string; direction: FlowDirection }
    | { type: "hub"; direction: FlowDirection }
    | { type: "link"; link: ComputedLinkPath }
    | null;

interface TooltipState {
    x: number;
    y: number;
    containerWidth: number;
    target: Exclude<HoverTarget, null>;
}

interface Particle {
    linkIndex: number;
    /** Progress along curve [0..1]: inflow travels 0 -> 1, outflow travels 1 -> 0 */
    t: number;
    speed: number;
    laneOffset: number;
    radius: number;
}

/* -------------------------------------------------------------------------- */
/*                             Chart Constants                                */
/* -------------------------------------------------------------------------- */

const SVG_WIDTH = 1200;
const SVG_HEIGHT = 648;

const SECTOR_SURGE_X = 48;
const SECTOR_LABEL_X = 124;
const SECTOR_BAR_X = 134;
const SECTOR_BAR_MAX_W = 152;

const HUB_X0 = 716;
const HUB_WIDTH = 10;
const HUB_X1 = HUB_X0 + HUB_WIDTH;

const STOCK_DOT_X = 872;
const STOCK_SYMBOL_X = 886;
const STOCK_VALUE_X = 1170;

const CHART_TOP = 24;
const CHART_BOTTOM = 618;

const INFLOW_COLOR_LIGHT = "#059669";
const OUTFLOW_COLOR_LIGHT = "#dc2626";
const INFLOW_COLOR_DARK = "#10b981";
const OUTFLOW_COLOR_DARK = "#f43f5e";

/* -------------------------------------------------------------------------- */
/*                                Formatting                                  */
/* -------------------------------------------------------------------------- */

const inrFormatter = new Intl.NumberFormat("en-IN");

function formatCroreValue(value: number): string {
    return inrFormatter.format(Math.round(Math.abs(value)));
}

function formatSignedRupee(value: number, direction: FlowDirection): string {
    const prefix = direction === "inflow" ? "+₹" : "-₹";
    return `${prefix}${formatCroreValue(value)}`;
}

/** Estimates SVG text width for uppercase stock tickers in sans-serif */
function estimateTickerWidth(symbol: string, fontSize: number): number {
    let units = 0;
    for (const ch of symbol) {
        if (ch === "I" || ch === "L" || ch === "T" || ch === "1") units += 0.48;
        else if (ch === "W" || ch === "M") units += 0.88;
        else units += 0.66;
    }
    return units * fontSize;
}

/* -------------------------------------------------------------------------- */
/*                          Cubic Bezier Evaluation                           */
/* -------------------------------------------------------------------------- */

/**
 * Evaluates a horizontal Sankey cubic Bezier (matching d3-sankey's sankeyLinkHorizontal)
 * at parameter t in [0, 1], returning point coordinates, unit tangent, and unit normal.
 */
function sampleSankeyBezier(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    t: number
): { x: number; y: number; dx: number; dy: number; nx: number; ny: number } {
    const mx = (x0 + x1) * 0.5;
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;

    const x =
        mt2 * mt * x0 + 3 * mt2 * t * mx + 3 * mt * t2 * mx + t2 * t * x1;
    const y =
        mt2 * mt * y0 + 3 * mt2 * t * y0 + 3 * mt * t2 * y1 + t2 * t * y1;

    const dx = 3 * mt2 * (mx - x0) + 3 * t2 * (x1 - mx);
    const dy = 6 * mt * t * (y1 - y0);
    const len = Math.hypot(dx, dy) || 1;

    return {
        x,
        y,
        dx: dx / len,
        dy: dy / len,
        nx: -dy / len,
        ny: dx / len,
    };
}

/* -------------------------------------------------------------------------- */
/*                              Helper Icons                                  */
/* -------------------------------------------------------------------------- */

function FlowWaveIcon({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 20 16"
            fill="none"
            className={className}
            aria-hidden="true"
        >
            <path
                d="M1.5 3.5C3.5 1.8 5.5 1.8 7.5 3.5C9.5 5.2 11.5 5.2 13.5 3.5C15.5 1.8 17.2 1.8 18.5 3.2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
            <path
                d="M1.5 8C3.5 6.3 5.5 6.3 7.5 8C9.5 9.7 11.5 9.7 13.5 8C15.5 6.3 17.2 6.3 18.5 7.7"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
            <path
                d="M1.5 12.5C3.5 10.8 5.5 10.8 7.5 12.5C9.5 14.2 11.5 14.2 13.5 12.5C15.5 10.8 17.2 10.8 18.5 12.2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
}

function SurgeBoltIcon({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 14 14"
            fill="currentColor"
            className={className}
            aria-hidden="true"
        >
            <path d="M7.9 1.2L3.2 7.6h3.3l-.9 5.2 5.2-6.8H7.4l.5-4.8z" />
        </svg>
    );
}

function FlaskIcon({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 16 16"
            fill="none"
            className={className}
            aria-hidden="true"
        >
            <path
                d="M6 2.5h4M6.75 2.5v3.2L3.6 11.4A1.4 1.4 0 004.8 13.5h6.4a1.4 1.4 0 001.2-2.1L9.25 5.7V2.5"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M4.8 10.4h6.4"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
            />
        </svg>
    );
}

function PanelToggleIcon({
    collapsed,
    className,
}: {
    collapsed: boolean;
    className?: string;
}) {
    return (
        <svg
            viewBox="0 0 18 18"
            fill="none"
            className={className}
            aria-hidden="true"
        >
            <rect
                x="2.25"
                y="2.75"
                width="13.5"
                height="12.5"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.3"
            />
            <path d="M6.5 2.75v12.5" stroke="currentColor" strokeWidth="1.3" />
            <path
                d={
                    collapsed
                        ? "M10.25 6.75L12.5 9l-2.25 2.25"
                        : "M12.25 6.75L10 9l2.25 2.25"
                }
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/* -------------------------------------------------------------------------- */
/*                            Main Chart Component                            */
/* -------------------------------------------------------------------------- */

export default function MoneyFlowChart({
    sectors: propSectors,
    stocks: propStocks,
    links: propLinks,
    data,
    totalInflow: propTotalInflow,
    totalOutflow: propTotalOutflow,
    title = "Money flow",
    badgeLabel: propBadgeLabel,
    statusText,
    statusDotClass,
    onBadgeClick,
    headerActions,
    footerNote: propFooterNote,
    animateParticles = true,
    className = "",
}: MoneyFlowChartProps) {
    const { isDark } = useTheme();
    const inflowColor = isDark ? INFLOW_COLOR_DARK : INFLOW_COLOR_LIGHT;
    const outflowColor = isDark ? OUTFLOW_COLOR_DARK : OUTFLOW_COLOR_LIGHT;
    const svgTextPrimary = isDark ? "#f8fafc" : "#0a0f1a";
    const svgTextSecondary = isDark ? "#cbd5e1" : "#334155";
    const svgTextMuted = isDark ? "#94a3b8" : "#64748b";
    const svgHaloStroke = isDark ? "#0d1118" : "#ffffff";
    const surgeDotCore = isDark ? "#fbbf24" : "#b45309";
    const surgeDotGlow = isDark ? "rgba(251, 191, 36, 0.35)" : "rgba(217, 119, 6, 0.28)";

    const uid = useId().replace(/:/g, "");
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const [isCollapsed, setIsCollapsed] = useState(false);
    const [hoverTarget, setHoverTarget] = useState<HoverTarget>(null);
    const [tooltip, setTooltip] = useState<TooltipState | null>(null);

    const hoverTargetRef = useRef<HoverTarget>(null);
    useEffect(() => {
        hoverTargetRef.current = hoverTarget;
    }, [hoverTarget]);

    const dataSectors = data?.sectors;
    const dataStocks = data?.stocks;
    const dataLinks = data?.links;
    const dataTotalInflow = data?.totalInflow;
    const dataTotalOutflow = data?.totalOutflow;

    const sectors = useMemo(
        () => propSectors ?? dataSectors ?? MONEY_FLOW_SAMPLE_DATA.sectors,
        [propSectors, dataSectors]
    );

    const stocks = useMemo(
        () => propStocks ?? dataStocks ?? MONEY_FLOW_SAMPLE_DATA.stocks,
        [propStocks, dataStocks]
    );

    const rawLinks = useMemo(() => {
        if (propLinks) return propLinks;
        if (dataLinks) return dataLinks;
        if (propSectors || propStocks) {
            const derived: MoneyFlowLink[] = [];
            for (const s of sectors) {
                const baseIntensity = s.intensity ?? 0.55;
                if (s.inflow > 0) {
                    derived.push({
                        id: `link-${s.id}-in`,
                        source: `sector:${s.id}:in`,
                        target: HUB_INFLOW_ID,
                        value: s.inflow,
                        direction: "inflow",
                        intensity: baseIntensity,
                        surge: Boolean(s.surge),
                        sectorId: s.id,
                    });
                }
                if (s.outflow > 0) {
                    derived.push({
                        id: `link-${s.id}-out`,
                        source: `sector:${s.id}:out`,
                        target: HUB_OUTFLOW_ID,
                        value: s.outflow,
                        direction: "outflow",
                        intensity: Math.max(0.18, baseIntensity * 0.72),
                        surge: false,
                        sectorId: s.id,
                    });
                }
            }
            for (const st of stocks) {
                derived.push({
                    id: `link-stock-${st.symbol}`,
                    source: st.direction === "inflow" ? HUB_INFLOW_ID : HUB_OUTFLOW_ID,
                    target: `stock:${st.symbol}`,
                    value: st.value,
                    direction: st.direction,
                    intensity: st.intensity ?? (st.surge ? 0.85 : 0.58),
                    surge: Boolean(st.surge),
                    sectorId: st.sectorId,
                });
            }
            return derived;
        }
        return MONEY_FLOW_SAMPLE_DATA.links;
    }, [propLinks, dataLinks, propSectors, propStocks, sectors, stocks]);

    const badgeLabel = propBadgeLabel ?? data?.badgeLabel ?? "Example";
    const footerNote = propFooterNote ?? data?.footerNote ?? "Example data";

    const computedTotalInflow = useMemo(() => {
        if (typeof propTotalInflow === "number") return propTotalInflow;
        if (typeof dataTotalInflow === "number") return dataTotalInflow;
        return sectors.reduce((sum, s) => sum + Math.max(0, s.inflow), 0);
    }, [propTotalInflow, dataTotalInflow, sectors]);

    const computedTotalOutflow = useMemo(() => {
        if (typeof propTotalOutflow === "number") return propTotalOutflow;
        if (typeof dataTotalOutflow === "number") return dataTotalOutflow;
        return sectors.reduce((sum, s) => sum + Math.max(0, s.outflow), 0);
    }, [propTotalOutflow, dataTotalOutflow, sectors]);

    const sectorMap = useMemo(() => {
        const map = new Map<string, SectorFlowItem>();
        for (const s of sectors) map.set(s.id, s);
        return map;
    }, [sectors]);

    const stockMap = useMemo(() => {
        const map = new Map<string, StockFlowItem>();
        for (const st of stocks) map.set(st.symbol, st);
        return map;
    }, [stocks]);

    /* ------------------------------------------------------------------------ */
    /*                     D3-Sankey & Coordinate Layout                        */
    /* ------------------------------------------------------------------------ */

    const layout = useMemo(() => {
        const sectorOrder = new Map<string, number>();
        sectors.forEach((s, i) => sectorOrder.set(s.id, i));

        const inflowStocks = stocks.filter((s) => s.direction === "inflow");
        const outflowStocks = stocks.filter((s) => s.direction === "outflow");

        // 1. Left sector bar geometry
        const maxSectorFlow = Math.max(
            1,
            ...sectors.map((s) => Math.max(s.inflow, s.outflow))
        );
        const sectorRowCount = Math.max(1, sectors.length);
        const rowSpan = (CHART_BOTTOM - CHART_TOP) / sectorRowCount;

        const sectorRows: PositionedSectorRow[] = sectors.map((sector, index) => {
            const centerY = CHART_TOP + (index + 0.5) * rowSpan;
            const hasBoth = sector.inflow > 0 && sector.outflow > 0;
            const inBarWidth =
                sector.inflow > 0
                    ? Math.max(3.5, (sector.inflow / maxSectorFlow) * SECTOR_BAR_MAX_W)
                    : 0;
            const outBarWidth =
                sector.outflow > 0
                    ? Math.max(3.5, (sector.outflow / maxSectorFlow) * SECTOR_BAR_MAX_W)
                    : 0;

            const inBarY = hasBoth ? centerY - 5.4 : centerY - 2.6;
            const outBarY = hasBoth ? centerY + 2.0 : centerY - 2.6;

            return {
                sector,
                index,
                centerY,
                inBarY,
                inBarWidth,
                outBarY,
                outBarWidth,
            };
        });

        const sectorRowById = new Map<string, PositionedSectorRow>();
        for (const row of sectorRows) {
            sectorRowById.set(row.sector.id, row);
        }

        // 2. Central split vertical hub bars — matched precisely to reference proportions
        //    Green INFLOW bar sits around y=182..412 (~230px), Red OUTFLOW bar y=440..532 (~92px)
        const sumLeftIn = Math.max(
            1,
            sectors.reduce((sum, s) => sum + Math.max(0, s.inflow), 0)
        );
        const sumLeftOut = Math.max(
            1,
            sectors.reduce((sum, s) => sum + Math.max(0, s.outflow), 0)
        );
        const combinedSectorVol = sumLeftIn + sumLeftOut;

        const hubTotalSpan = 322;
        const hubInHeight = Math.max(
            84,
            Math.round((sumLeftIn / combinedSectorVol) * hubTotalSpan)
        );
        const hubOutHeight = Math.max(
            64,
            Math.round((sumLeftOut / combinedSectorVol) * hubTotalSpan)
        );
        const hubGap = 28;

        const hubInY0 = 182;
        const hubInY1 = hubInY0 + hubInHeight;
        const hubOutY0 = hubInY1 + hubGap;
        const hubOutY1 = hubOutY0 + hubOutHeight;

        // Unified ₹-to-pixel scale shared by inflow & outflow ribbons
        const unifiedPxPerCrore = Math.min(
            (hubInHeight - 10) / sumLeftIn,
            (hubOutHeight - 10) / sumLeftOut
        );

        // 3. Right-column stock positions aligned precisely with reference image:
        //    - INFLOW header sits cleanly above HDFCBANK (around y=110..138)
        //    - HDFCBANK sits slightly above the green hub top (y=168), LAURUSLABS near bottom (y=404)
        //    - OUTFLOW header aligns near the top of the red hub (y=424..452)
        //    - Outflow stocks fan downward below the red hub (y=476..602)
        const inflowHeaderY = Math.max(68, hubInY0 - 68);
        const inflowListStartY = Math.max(132, hubInY0 - 14);
        const inflowListEndY = Math.max(inflowListStartY + 140, hubInY1 - 8);
        const inflowStep =
            inflowStocks.length > 1
                ? (inflowListEndY - inflowListStartY) / (inflowStocks.length - 1)
                : 0;

        const positionedInflowStocks: PositionedStockRow[] = inflowStocks.map(
            (stock, idx) => ({
                stock,
                dotX: STOCK_DOT_X,
                dotY:
                    inflowStocks.length === 1
                        ? (inflowListStartY + inflowListEndY) * 0.5
                        : inflowListStartY + idx * inflowStep,
            })
        );

        const outflowHeaderY = Math.max(inflowListEndY + 22, hubOutY0 - 16);
        const outflowListStartY = outflowHeaderY + 52;
        const outflowListEndY = Math.max(outflowListStartY + 72, CHART_BOTTOM - 16);
        const outflowStep =
            outflowStocks.length > 1
                ? (outflowListEndY - outflowListStartY) / (outflowStocks.length - 1)
                : 0;

        const positionedOutflowStocks: PositionedStockRow[] = outflowStocks.map(
            (stock, idx) => ({
                stock,
                dotX: STOCK_DOT_X,
                dotY:
                    outflowStocks.length === 1
                        ? (outflowListStartY + outflowListEndY) * 0.5
                        : outflowListStartY + idx * outflowStep,
            })
        );

        const stockRowBySymbol = new Map<string, PositionedStockRow>();
        for (const row of [...positionedInflowStocks, ...positionedOutflowStocks]) {
            stockRowBySymbol.set(row.stock.symbol, row);
        }

        // 4. Compute d3-sankey graph topology and sankeyLinkHorizontal() Bezier generator
        const nodeMap = new Map<string, LayoutNodeExtra>();
        const ensureNode = (node: LayoutNodeExtra) => {
            if (!nodeMap.has(node.id)) nodeMap.set(node.id, node);
        };

        ensureNode({ id: HUB_INFLOW_ID, kind: "hub", direction: "inflow" });
        ensureNode({ id: HUB_OUTFLOW_ID, kind: "hub", direction: "outflow" });

        for (const s of sectors) {
            if (s.inflow > 0) {
                ensureNode({
                    id: `sector:${s.id}:in`,
                    kind: "sector-in",
                    direction: "inflow",
                    sectorId: s.id,
                });
            }
            if (s.outflow > 0) {
                ensureNode({
                    id: `sector:${s.id}:out`,
                    kind: "sector-out",
                    direction: "outflow",
                    sectorId: s.id,
                });
            }
        }

        for (const st of stocks) {
            ensureNode({
                id: `stock:${st.symbol}`,
                kind: "stock",
                direction: st.direction,
                sectorId: st.sectorId,
                stockSymbol: st.symbol,
            });
        }

        const validLinks: Array<
            LayoutLinkExtra & { source: string; target: string; value: number }
        > = [];

        for (const l of rawLinks) {
            if (l.value <= 0) continue;
            if (!nodeMap.has(l.source) || !nodeMap.has(l.target)) continue;

            const stockSymbol = l.target.startsWith("stock:")
                ? l.target.slice(6)
                : undefined;
            const inferredSectorId =
                l.sectorId ??
                (l.source.startsWith("sector:")
                    ? l.source.split(":")[1]
                    : stockSymbol
                        ? stockMap.get(stockSymbol)?.sectorId
                        : undefined);

            validLinks.push({
                id: l.id,
                source: l.source,
                target: l.target,
                value: l.value,
                direction: l.direction,
                intensity: l.intensity ?? 0.55,
                surge: Boolean(l.surge),
                sectorId: inferredSectorId,
                stockSymbol,
            });
        }

        const sankeyGenerator = d3Sankey<LayoutNodeExtra, LayoutLinkExtra>()
            .nodeId((d) => d.id)
            .nodeWidth(HUB_WIDTH)
            .nodePadding(6)
            .extent([
                [SECTOR_BAR_X, CHART_TOP],
                [STOCK_DOT_X, CHART_BOTTOM],
            ])
            .iterations(0);

        const graphInput: SankeyGraph<LayoutNodeExtra, LayoutLinkExtra> = {
            nodes: Array.from(nodeMap.values()).map((n) => ({ ...n })),
            links: validLinks.map((l) => ({ ...l })),
        };

        const computedGraph = sankeyGenerator(graphInput);

        const leftInLinks: FlowSankeyLink[] = [];
        const leftOutLinks: FlowSankeyLink[] = [];
        const rightInLinks: FlowSankeyLink[] = [];
        const rightOutLinks: FlowSankeyLink[] = [];
        const directLinks: FlowSankeyLink[] = [];

        for (const link of computedGraph.links) {
            const src = link.source as FlowSankeyNode;
            const tgt = link.target as FlowSankeyNode;
            if (tgt.id === HUB_INFLOW_ID) leftInLinks.push(link);
            else if (tgt.id === HUB_OUTFLOW_ID) leftOutLinks.push(link);
            else if (src.id === HUB_INFLOW_ID) rightInLinks.push(link);
            else if (src.id === HUB_OUTFLOW_ID) rightOutLinks.push(link);
            else directLinks.push(link);
        }

        leftInLinks.sort(
            (a, b) =>
                (sectorOrder.get(a.sectorId ?? "") ?? 999) -
                (sectorOrder.get(b.sectorId ?? "") ?? 999)
        );
        leftOutLinks.sort(
            (a, b) =>
                (sectorOrder.get(a.sectorId ?? "") ?? 999) -
                (sectorOrder.get(b.sectorId ?? "") ?? 999)
        );

        const stockOrder = new Map<string, number>();
        stocks.forEach((s, i) => stockOrder.set(s.symbol, i));
        rightInLinks.sort(
            (a, b) =>
                (stockOrder.get(a.stockSymbol ?? "") ?? 999) -
                (stockOrder.get(b.stockSymbol ?? "") ?? 999)
        );
        rightOutLinks.sort(
            (a, b) =>
                (stockOrder.get(a.stockSymbol ?? "") ?? 999) -
                (stockOrder.get(b.stockSymbol ?? "") ?? 999)
        );

        const linkPathGen = sankeyLinkHorizontal<LayoutNodeExtra, LayoutLinkExtra>();

        // Left-side ribbons (Sector <-> Hub)
        const buildHubSideLinks = (
            groupLinks: FlowSankeyLink[],
            hubY0: number,
            hubY1: number,
            direction: FlowDirection
        ): ComputedLinkPath[] => {
            const totalVal = Math.max(
                1,
                groupLinks.reduce((sum, l) => sum + l.value, 0)
            );
            const hubSpan = Math.max(20, hubY1 - hubY0 - 8);
            let cursorY = hubY0 + 4;

            return groupLinks.map((link) => {
                const sRow = link.sectorId
                    ? sectorRowById.get(link.sectorId)
                    : undefined;

                const share = link.value / totalVal;
                const slotH = share * hubSpan;
                const targetY = cursorY + slotH * 0.5;
                cursorY += slotH;

                const barW =
                    direction === "inflow"
                        ? sRow?.inBarWidth ?? 8
                        : sRow?.outBarWidth ?? 8;
                const x0 = SECTOR_BAR_X + barW;
                const y0 =
                    direction === "inflow"
                        ? (sRow?.inBarY ?? targetY) + 2.6
                        : (sRow?.outBarY ?? targetY) + 2.6;
                const x1 = HUB_X0;
                const y1 = targetY;

                const rawStroke = link.value * unifiedPxPerCrore;
                const strokeWidth = Math.max(1.1, Math.min(24, rawStroke * 0.85));

                const pathD =
                    linkPathGen({
                        ...link,
                        source: { ...(link.source as FlowSankeyNode), x1: x0 },
                        target: { ...(link.target as FlowSankeyNode), x0: x1 },
                        y0,
                        y1,
                    }) ?? "";

                return {
                    id: link.id,
                    sourceId: (link.source as FlowSankeyNode).id,
                    targetId: (link.target as FlowSankeyNode).id,
                    direction,
                    value: link.value,
                    intensity: link.intensity,
                    surge: link.surge,
                    sectorId: link.sectorId,
                    stockSymbol: link.stockSymbol,
                    isRightSide: false,
                    x0,
                    y0,
                    x1,
                    y1,
                    pathD,
                    strokeWidth,
                };
            });
        };

        // Right-side lines (Hub <-> Stock): thin, crisp curved lines matching reference
        const buildRightSideLinks = (
            groupLinks: FlowSankeyLink[],
            hubY0: number,
            hubY1: number,
            direction: FlowDirection
        ): ComputedLinkPath[] => {
            const maxStockVal = Math.max(1, ...groupLinks.map((l) => l.value));
            const count = groupLinks.length;
            const startPad = direction === "inflow" ? 12 : 9;
            const span = Math.max(12, hubY1 - hubY0 - startPad * 2);

            return groupLinks.map((link, idx) => {
                const stRow = link.stockSymbol
                    ? stockRowBySymbol.get(link.stockSymbol)
                    : undefined;
                const x0 = HUB_X1;
                const y0 =
                    count <= 1
                        ? (hubY0 + hubY1) * 0.5
                        : hubY0 + startPad + (idx / (count - 1)) * span;
                const x1 = stRow?.dotX ?? STOCK_DOT_X;
                const y1 = stRow?.dotY ?? y0;

                const ratio = link.value / maxStockVal;
                const strokeWidth =
                    direction === "inflow"
                        ? 1.15 + ratio * 1.15
                        : 1.0 + ratio * 0.7;

                const pathD =
                    linkPathGen({
                        ...link,
                        source: { ...(link.source as FlowSankeyNode), x1: x0 },
                        target: { ...(link.target as FlowSankeyNode), x0: x1 },
                        y0,
                        y1,
                    }) ?? "";

                return {
                    id: link.id,
                    sourceId: (link.source as FlowSankeyNode).id,
                    targetId: (link.target as FlowSankeyNode).id,
                    direction,
                    value: link.value,
                    intensity: link.intensity,
                    surge: link.surge,
                    sectorId: link.sectorId,
                    stockSymbol: link.stockSymbol,
                    isRightSide: true,
                    x0,
                    y0,
                    x1,
                    y1,
                    pathD,
                    strokeWidth,
                };
            });
        };

        const buildDirectLinks = (
            groupLinks: FlowSankeyLink[]
        ): ComputedLinkPath[] => {
            return groupLinks.map((link) => {
                const sRow = link.sectorId
                    ? sectorRowById.get(link.sectorId)
                    : undefined;
                const stRow = link.stockSymbol
                    ? stockRowBySymbol.get(link.stockSymbol)
                    : undefined;
                const isInflow = link.direction === "inflow";
                const barW = isInflow ? sRow?.inBarWidth ?? 8 : sRow?.outBarWidth ?? 8;
                const x0 = SECTOR_BAR_X + barW;
                const y0 =
                    (isInflow ? sRow?.inBarY : sRow?.outBarY) !== undefined
                        ? (isInflow ? sRow!.inBarY : sRow!.outBarY) + 2.6
                        : (link.y0 ?? CHART_TOP + 40);
                const x1 = stRow?.dotX ?? STOCK_DOT_X;
                const y1 = stRow?.dotY ?? (link.y1 ?? y0);
                const strokeWidth = Math.max(
                    1.2,
                    Math.min(20, link.value * unifiedPxPerCrore)
                );
                const pathD =
                    linkPathGen({
                        ...link,
                        source: { ...(link.source as FlowSankeyNode), x1: x0 },
                        target: { ...(link.target as FlowSankeyNode), x0: x1 },
                        y0,
                        y1,
                    }) ?? "";

                return {
                    id: link.id,
                    sourceId: (link.source as FlowSankeyNode).id,
                    targetId: (link.target as FlowSankeyNode).id,
                    direction: link.direction,
                    value: link.value,
                    intensity: link.intensity,
                    surge: link.surge,
                    sectorId: link.sectorId,
                    stockSymbol: link.stockSymbol,
                    isRightSide: false,
                    x0,
                    y0,
                    x1,
                    y1,
                    pathD,
                    strokeWidth,
                };
            });
        };

        const computedLinks: ComputedLinkPath[] = [
            ...buildHubSideLinks(leftInLinks, hubInY0, hubInY1, "inflow"),
            ...buildHubSideLinks(leftOutLinks, hubOutY0, hubOutY1, "outflow"),
            ...buildRightSideLinks(rightInLinks, hubInY0, hubInY1, "inflow"),
            ...buildRightSideLinks(rightOutLinks, hubOutY0, hubOutY1, "outflow"),
            ...buildDirectLinks(directLinks),
        ];

        return {
            sectorRows,
            positionedInflowStocks,
            positionedOutflowStocks,
            inflowHeaderY,
            outflowHeaderY,
            hubInY0,
            hubInY1,
            hubOutY0,
            hubOutY1,
            computedLinks,
        };
    }, [sectors, stocks, rawLinks, stockMap]);

    /* ------------------------------------------------------------------------ */
    /*                     Hover & Related-Flow Highlight Logic                 */
    /* ------------------------------------------------------------------------ */

    const isLinkHighlighted = useCallback(
        (link: ComputedLinkPath, target: HoverTarget): boolean => {
            if (!target) return true;

            switch (target.type) {
                case "sector":
                    return link.sectorId === target.sectorId;
                case "stock":
                    if (link.stockSymbol === target.symbol) return true;
                    return (
                        Boolean(target.sectorId) &&
                        link.sectorId === target.sectorId &&
                        link.direction === target.direction &&
                        !link.isRightSide
                    );
                case "hub":
                    return link.direction === target.direction;
                case "link":
                    return link.id === target.link.id;
            }
        },
        []
    );

    const isSectorHighlighted = useCallback(
        (sectorId: string, target: HoverTarget): boolean => {
            if (!target) return true;
            if (target.type === "sector") return target.sectorId === sectorId;
            if (target.type === "stock") return target.sectorId === sectorId;
            if (target.type === "link") return target.link.sectorId === sectorId;
            if (target.type === "hub") {
                const s = sectorMap.get(sectorId);
                if (!s) return false;
                return target.direction === "inflow" ? s.inflow > 0 : s.outflow > 0;
            }
            return true;
        },
        [sectorMap]
    );

    const isStockHighlighted = useCallback(
        (stock: StockFlowItem, target: HoverTarget): boolean => {
            if (!target) return true;
            if (target.type === "stock") return target.symbol === stock.symbol;
            if (target.type === "sector") return stock.sectorId === target.sectorId;
            if (target.type === "hub") return stock.direction === target.direction;
            if (target.type === "link") {
                return (
                    target.link.stockSymbol === stock.symbol ||
                    (target.link.sectorId === stock.sectorId &&
                        target.link.direction === stock.direction)
                );
            }
            return true;
        },
        []
    );

    /* ------------------------------------------------------------------------ */
    /*               High-Performance Canvas Particle Animation Loop            */
    /* ------------------------------------------------------------------------ */

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || isCollapsed) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = SVG_WIDTH * dpr;
        canvas.height = SVG_HEIGHT * dpr;

        const links = layout.computedLinks;
        if (links.length === 0) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }

        const maxLinkVal = Math.max(1, ...links.map((l) => l.value));

        const particles: Particle[] = [];
        links.forEach((link, linkIndex) => {
            const valNorm = Math.sqrt(link.value / maxLinkVal);
            const baseCount = link.isRightSide
                ? Math.round(3 + link.intensity * 6)
                : Math.round(3 + link.intensity * 14 + valNorm * 14);

            for (let i = 0; i < baseCount; i++) {
                const phaseOffset = ((i * 0.6180339887) % 1) * 0.08;
                const laneSeed = ((i * 0.3819660113 + linkIndex * 0.17) % 1) * 2 - 1;

                particles.push({
                    linkIndex,
                    t: (i / baseCount + phaseOffset) % 1,
                    speed:
                        (0.05 + link.intensity * 0.15) *
                        (link.surge ? 1.18 : 1) *
                        (0.86 + (i % 5) * 0.07),
                    laneOffset: link.isRightSide ? laneSeed * 0.08 : laneSeed * 0.36,
                    radius: link.isRightSide
                        ? 1.35 + link.intensity * 0.35
                        : 1.45 + Math.min(0.8, link.strokeWidth * 0.038),
                });
            }
        });

        const prefersReducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

        let rafId = 0;
        let lastTime = performance.now();

        const drawFrame = (now: number) => {
            const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
            lastTime = now;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, SVG_WIDTH, SVG_HEIGHT);

            const activeHover = hoverTargetRef.current;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                const link = links[p.linkIndex];
                const isInflow = link.direction === "inflow";

                // Green inflow moves left -> right (0 -> 1); Red outflow moves right -> left (1 -> 0)
                if (animateParticles && !prefersReducedMotion) {
                    if (isInflow) {
                        p.t += p.speed * dt;
                        if (p.t >= 1) p.t -= 1;
                    } else {
                        p.t -= p.speed * dt;
                        if (p.t <= 0) p.t += 1;
                    }
                }

                const highlighted = isLinkHighlighted(link, activeHover);
                const alphaScale = activeHover ? (highlighted ? 1 : 0.1) : 1;
                if (alphaScale <= 0.05) continue;

                const pt = sampleSankeyBezier(link.x0, link.y0, link.x1, link.y1, p.t);

                const endTaper = Math.sin(Math.PI * p.t);
                const lateral =
                    p.laneOffset * Math.max(0.5, link.strokeWidth - 1) * endTaper;
                const px = pt.x + pt.nx * lateral;
                const py = pt.y + pt.ny * lateral;

                const angle = isInflow
                    ? Math.atan2(pt.dy, pt.dx)
                    : Math.atan2(-pt.dy, -pt.dx);

                ctx.save();
                ctx.globalAlpha = alphaScale;
                ctx.translate(px, py);
                ctx.rotate(angle);

                // Soft glowing halo: warm amber-brown surge bloom matching theme
                if (link.surge) {
                    const glowR = p.radius * 5.4;
                    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
                    grad.addColorStop(
                        0,
                        isDark ? "rgba(251, 191, 36, 0.45)" : "rgba(217, 119, 6, 0.38)"
                    );
                    grad.addColorStop(
                        0.45,
                        isDark ? "rgba(245, 158, 11, 0.22)" : "rgba(234, 88, 12, 0.16)"
                    );
                    grad.addColorStop(1, "rgba(245, 158, 11, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    const glowR = p.radius * 2.6;
                    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
                    grad.addColorStop(
                        0,
                        isInflow
                            ? isDark
                                ? "rgba(16, 185, 129, 0.38)"
                                : "rgba(21, 128, 61, 0.28)"
                            : isDark
                              ? "rgba(244, 63, 94, 0.34)"
                              : "rgba(220, 38, 38, 0.24)"
                    );
                    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
                    ctx.fill();
                }

                // Subtle trailing wake behind the droplet
                ctx.fillStyle = isInflow
                    ? isDark
                        ? "rgba(52, 211, 153, 0.35)"
                        : "rgba(20, 83, 45, 0.24)"
                    : isDark
                      ? "rgba(251, 113, 133, 0.34)"
                      : "rgba(185, 28, 28, 0.22)";
                ctx.beginPath();
                ctx.ellipse(
                    -p.radius * 1.1,
                    0,
                    p.radius * 1.65,
                    p.radius * 0.68,
                    0,
                    0,
                    Math.PI * 2
                );
                ctx.fill();

                // Crisp glowing orb core
                ctx.fillStyle = isInflow
                    ? isDark
                        ? "#34d399"
                        : "#065f46"
                    : isDark
                      ? "#fb7185"
                      : "#b91c1c";
                ctx.beginPath();
                ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }

            if (animateParticles && !prefersReducedMotion) {
                rafId = requestAnimationFrame(drawFrame);
            }
        };

        rafId = requestAnimationFrame(drawFrame);

        return () => {
            cancelAnimationFrame(rafId);
        };
    }, [layout.computedLinks, animateParticles, isCollapsed, isLinkHighlighted, isDark]);

    /* ------------------------------------------------------------------------ */
    /*                           Tooltip Positioning                            */
    /* ------------------------------------------------------------------------ */

    const updateTooltipPosition = useCallback(
        (e: React.MouseEvent, target: Exclude<HoverTarget, null>) => {
            const container = containerRef.current;
            if (!container) return;
            const rect = container.getBoundingClientRect();
            setHoverTarget(target);
            setTooltip({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                containerWidth: rect.width,
                target,
            });
        },
        []
    );

    const clearHover = useCallback(() => {
        setHoverTarget(null);
        setTooltip(null);
    }, []);

    /* ------------------------------------------------------------------------ */
    /*                                  Render                                  */
    /* ------------------------------------------------------------------------ */

    return (
        <section
            ref={containerRef}
            aria-label={title}
            className={`relative w-full rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118] ${className}`}
        >
            {/* Header & Legend */}
            <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200/80 px-3.5 py-3 sm:gap-3 sm:px-7 sm:py-3.5 dark:border-[#1c2434]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-x-5">
                    <div className="flex items-center gap-2 text-slate-950 sm:gap-2.5 dark:text-white">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                            <FlowWaveIcon className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-sm font-extrabold tracking-tight text-slate-950 sm:text-base dark:text-white">
                            {title}
                        </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-slate-600 sm:gap-x-4 sm:text-xs dark:text-slate-400">
                        <span>Thickness = ₹ flow</span>
                        <span>Speed = RVOL</span>
                        <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                            <span className="relative inline-flex h-2.5 w-2.5 items-center justify-center">
                                <span className="absolute inset-0 rounded-full bg-amber-500/50 blur-[2px]" />
                                <span className="relative h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400" />
                            </span>
                            <SurgeBoltIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                            <span>Glow = surge</span>
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                    {statusText && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10.5px] font-bold text-slate-700 sm:px-2.5 sm:text-[11px] dark:border-[#242e42] dark:bg-[#131924] dark:text-slate-300">
                            {statusDotClass && (
                                <span className={`h-2 w-2 rounded-full ${statusDotClass}`} />
                            )}
                            <span>{statusText}</span>
                        </span>
                    )}
                    {headerActions}
                    {badgeLabel &&
                        (onBadgeClick ? (
                            <button
                                type="button"
                                onClick={onBadgeClick}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 transition-colors hover:bg-amber-100 sm:px-3 sm:py-1.5 sm:text-xs dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                            >
                                <FlaskIcon className="h-3.5 w-3.5" />
                                {badgeLabel}
                            </button>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 sm:px-3 sm:py-1.5 sm:text-xs dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
                                <FlaskIcon className="h-3.5 w-3.5" />
                                {badgeLabel}
                            </span>
                        ))}
                    <button
                        type="button"
                        onClick={() => setIsCollapsed((prev) => !prev)}
                        aria-expanded={!isCollapsed}
                        title={isCollapsed ? "Expand money flow" : "Collapse money flow"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:border-[#242e42] dark:text-slate-400 dark:hover:bg-[#1a2232] dark:hover:text-white"
                    >
                        <PanelToggleIcon collapsed={isCollapsed} className="h-4 w-4" />
                    </button>
                </div>
            </header>

            {/* Mobile Scroll Hint */}
            {!isCollapsed && (
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 md:hidden dark:border-[#1a2230] dark:bg-[#0a0e14] dark:text-slate-400">
                    <span>← Swipe chart horizontally →</span>
                    <span>Tap node to inspect</span>
                </div>
            )}

            {/* Main Responsive Chart Area */}
            {!isCollapsed && (
                <div className="relative overflow-x-auto px-2 pb-3 pt-1 sm:px-5">
                    <div className="relative min-w-[900px] w-full">
                        <svg
                            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                            className="block h-auto w-full select-none"
                            role="img"
                            aria-label="Sector to central inflow/outflow to stock money flow diagram"
                            onClick={clearHover}
                        >
                            <defs>
                                <filter
                                    id={`${uid}-surge-glow`}
                                    x="-15%"
                                    y="-25%"
                                    width="130%"
                                    height="150%"
                                >
                                    <feGaussianBlur stdDeviation="5.5" result="blur" />
                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>

                                <filter
                                    id={`${uid}-dot-glow`}
                                    x="-90%"
                                    y="-90%"
                                    width="280%"
                                    height="280%"
                                >
                                    <feGaussianBlur stdDeviation="2.1" result="blur" />
                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>

                                <linearGradient
                                    id={`${uid}-inflow-grad`}
                                    x1="0%"
                                    y1="0%"
                                    x2="100%"
                                    y2="0%"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor={isDark ? "#10b981" : "#16a34a"}
                                        stopOpacity={isDark ? "0.24" : "0.15"}
                                    />
                                    <stop
                                        offset="50%"
                                        stopColor={isDark ? "#34d399" : "#22c55e"}
                                        stopOpacity={isDark ? "0.20" : "0.13"}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor={isDark ? "#059669" : "#15803d"}
                                        stopOpacity={isDark ? "0.28" : "0.20"}
                                    />
                                </linearGradient>

                                <linearGradient
                                    id={`${uid}-outflow-grad`}
                                    x1="0%"
                                    y1="0%"
                                    x2="100%"
                                    y2="0%"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor={isDark ? "#f43f5e" : "#ef4444"}
                                        stopOpacity={isDark ? "0.25" : "0.18"}
                                    />
                                    <stop
                                        offset="50%"
                                        stopColor={isDark ? "#fb7185" : "#f87171"}
                                        stopOpacity={isDark ? "0.20" : "0.14"}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor={isDark ? "#e11d48" : "#dc2626"}
                                        stopOpacity={isDark ? "0.28" : "0.22"}
                                    />
                                </linearGradient>
                            </defs>

                            {/* Layer 1: Curved Flow Ribbons */}
                            <g className="flow-links">
                                {layout.computedLinks.map((link) => {
                                    const highlighted = isLinkHighlighted(link, hoverTarget);
                                    const isActiveHover = hoverTarget !== null && highlighted;

                                    const baseOpacity = hoverTarget
                                        ? highlighted
                                            ? 1
                                            : 0.14
                                        : 1;

                                    const isInflow = link.direction === "inflow";
                                    const strokeUrl = isInflow
                                        ? `url(#${uid}-inflow-grad)`
                                        : `url(#${uid}-outflow-grad)`;

                                    return (
                                        <g
                                            key={link.id}
                                            style={{
                                                opacity: baseOpacity,
                                                transition: "opacity 180ms ease",
                                            }}
                                            className="cursor-pointer"
                                            onMouseMove={(e) =>
                                                updateTooltipPosition(e, { type: "link", link })
                                            }
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                updateTooltipPosition(e, { type: "link", link });
                                            }}
                                            onMouseLeave={clearHover}
                                        >
                                            {/* Subtle ambient glow for surge bands */}
                                            {link.surge && (
                                                <path
                                                    d={link.pathD}
                                                    fill="none"
                                                    stroke={
                                                        isDark
                                                            ? "rgba(251, 191, 36, 0.18)"
                                                            : "rgba(234, 88, 12, 0.12)"
                                                    }
                                                    strokeWidth={link.strokeWidth + 6}
                                                    filter={`url(#${uid}-surge-glow)`}
                                                />
                                            )}

                                            {/* Hover emphasis */}
                                            {isActiveHover && (
                                                <path
                                                    d={link.pathD}
                                                    fill="none"
                                                    stroke={
                                                        isInflow
                                                            ? isDark
                                                                ? "rgba(52, 211, 153, 0.42)"
                                                                : "rgba(21, 128, 61, 0.28)"
                                                            : isDark
                                                              ? "rgba(251, 113, 133, 0.42)"
                                                              : "rgba(220, 38, 38, 0.28)"
                                                    }
                                                    strokeWidth={link.strokeWidth + 2}
                                                />
                                            )}

                                            {/* Main curved ribbon */}
                                            <path
                                                d={link.pathD}
                                                fill="none"
                                                stroke={strokeUrl}
                                                strokeWidth={link.strokeWidth}
                                            />

                                            {/* Invisible hit target for easy hovering on thin ribbons */}
                                            <path
                                                d={link.pathD}
                                                fill="none"
                                                stroke="transparent"
                                                strokeWidth={Math.max(10, link.strokeWidth + 4)}
                                            />
                                        </g>
                                    );
                                })}
                            </g>

                            {/* Layer 2: Central Split Vertical Bar (INFLOW top / OUTFLOW bottom) */}
                            <g className="central-hub">
                                <rect
                                    x={HUB_X0}
                                    y={layout.hubInY0}
                                    width={HUB_WIDTH}
                                    height={Math.max(16, layout.hubInY1 - layout.hubInY0)}
                                    rx={5}
                                    fill={inflowColor}
                                    className="cursor-pointer transition-opacity duration-200"
                                    style={{
                                        opacity:
                                            hoverTarget?.type === "hub" &&
                                                hoverTarget.direction !== "inflow"
                                                ? 0.35
                                                : 1,
                                    }}
                                    onMouseMove={(e) =>
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "inflow",
                                        })
                                    }
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "inflow",
                                        });
                                    }}
                                    onMouseLeave={clearHover}
                                />

                                <rect
                                    x={HUB_X0}
                                    y={layout.hubOutY0}
                                    width={HUB_WIDTH}
                                    height={Math.max(16, layout.hubOutY1 - layout.hubOutY0)}
                                    rx={5}
                                    fill={outflowColor}
                                    className="cursor-pointer transition-opacity duration-200"
                                    style={{
                                        opacity:
                                            hoverTarget?.type === "hub" &&
                                                hoverTarget.direction !== "outflow"
                                                ? 0.35
                                                : 1,
                                    }}
                                    onMouseMove={(e) =>
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "outflow",
                                        })
                                    }
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "outflow",
                                        });
                                    }}
                                    onMouseLeave={clearHover}
                                />
                            </g>

                            {/* Layer 3: Left Axis — Sectors, Horizontal Mini-Bars & Net ₹ Labels */}
                            <g className="sector-column">
                                {layout.sectorRows.map(
                                    ({
                                        sector,
                                        centerY,
                                        inBarY,
                                        inBarWidth,
                                        outBarY,
                                        outBarWidth,
                                    }) => {
                                        const highlighted = isSectorHighlighted(
                                            sector.id,
                                            hoverTarget
                                        );

                                        return (
                                            <g
                                                key={sector.id}
                                                className="cursor-pointer"
                                                style={{
                                                    opacity: hoverTarget ? (highlighted ? 1 : 0.32) : 1,
                                                    transition: "opacity 180ms ease",
                                                }}
                                                onMouseMove={(e) =>
                                                    updateTooltipPosition(e, {
                                                        type: "sector",
                                                        sectorId: sector.id,
                                                    })
                                                }
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    updateTooltipPosition(e, {
                                                        type: "sector",
                                                        sectorId: sector.id,
                                                    });
                                                }}
                                                onMouseLeave={clearHover}
                                            >
                                                <rect
                                                    x={16}
                                                    y={centerY - 12}
                                                    width={SECTOR_BAR_X + SECTOR_BAR_MAX_W + 46}
                                                    height={24}
                                                    fill="transparent"
                                                />

                                                {/* Left surge marker (paired amber glow dots right beside sector) */}
                                                {sector.surge && (
                                                    <g filter={`url(#${uid}-dot-glow)`}>
                                                        <circle
                                                            cx={SECTOR_SURGE_X}
                                                            cy={centerY - 2.6}
                                                            r={3.4}
                                                            fill={surgeDotGlow}
                                                        />
                                                        <circle
                                                            cx={SECTOR_SURGE_X}
                                                            cy={centerY - 2.6}
                                                            r={2.0}
                                                            fill={surgeDotCore}
                                                        />
                                                        <circle
                                                            cx={SECTOR_SURGE_X}
                                                            cy={centerY + 3.2}
                                                            r={3.4}
                                                            fill={surgeDotGlow}
                                                        />
                                                        <circle
                                                            cx={SECTOR_SURGE_X}
                                                            cy={centerY + 3.2}
                                                            r={2.0}
                                                            fill={surgeDotCore}
                                                        />
                                                    </g>
                                                )}

                                                {/* Sector Name */}
                                                <text
                                                    x={SECTOR_LABEL_X}
                                                    y={centerY + 4}
                                                    textAnchor="end"
                                                    fill={svgTextPrimary}
                                                    fontSize="12.5"
                                                    fontWeight="700"
                                                >
                                                    {sector.name}
                                                </text>

                                                {/* Positive (Green) Horizontal Bar & Label */}
                                                {sector.inflow > 0 && (
                                                    <>
                                                        <rect
                                                            x={SECTOR_BAR_X}
                                                            y={inBarY}
                                                            width={inBarWidth}
                                                            height={5.5}
                                                            rx={2.75}
                                                            fill={inflowColor}
                                                        />
                                                        <text
                                                            x={SECTOR_BAR_X + inBarWidth + 5}
                                                            y={inBarY + 4.4}
                                                            fill={svgTextSecondary}
                                                            fontSize="10.5"
                                                            fontWeight="700"
                                                            style={{
                                                                paintOrder: "stroke",
                                                                stroke: svgHaloStroke,
                                                                strokeWidth: "3.5px",
                                                                strokeLinejoin: "round",
                                                            }}
                                                        >
                                                            {formatSignedRupee(sector.inflow, "inflow")}
                                                        </text>
                                                    </>
                                                )}

                                                {/* Negative (Red) Horizontal Bar & Label */}
                                                {sector.outflow > 0 && (
                                                    <>
                                                        <rect
                                                            x={SECTOR_BAR_X}
                                                            y={outBarY}
                                                            width={outBarWidth}
                                                            height={5.5}
                                                            rx={2.75}
                                                            fill={outflowColor}
                                                        />
                                                        <text
                                                            x={SECTOR_BAR_X + outBarWidth + 5}
                                                            y={outBarY + 6}
                                                            fill={svgTextMuted}
                                                            fontSize="10.5"
                                                            fontWeight="700"
                                                            style={{
                                                                paintOrder: "stroke",
                                                                stroke: svgHaloStroke,
                                                                strokeWidth: "3.5px",
                                                                strokeLinejoin: "round",
                                                            }}
                                                        >
                                                            {formatSignedRupee(sector.outflow, "outflow")}
                                                        </text>
                                                    </>
                                                )}
                                            </g>
                                        );
                                    }
                                )}
                            </g>

                            {/* Layer 4: Right Axis — Inflow & Outflow Totals + Individual Stocks */}
                            <g className="stock-column">
                                {/* INFLOW Header & Total */}
                                <g
                                    className="cursor-pointer"
                                    onMouseMove={(e) =>
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "inflow",
                                        })
                                    }
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "inflow",
                                        });
                                    }}
                                    onMouseLeave={clearHover}
                                >
                                    <circle
                                        cx={STOCK_DOT_X}
                                        cy={layout.inflowHeaderY - 4}
                                        r={3.2}
                                        fill={inflowColor}
                                    />
                                    <text
                                        x={STOCK_DOT_X + 9}
                                        y={layout.inflowHeaderY}
                                        fill={svgTextSecondary}
                                        fontSize="11"
                                        fontWeight="800"
                                        letterSpacing="0.08em"
                                    >
                                        INFLOW
                                    </text>
                                    <text
                                        x={STOCK_DOT_X}
                                        y={layout.inflowHeaderY + 30}
                                        fill={svgTextPrimary}
                                        fontSize="25"
                                        fontWeight="800"
                                        letterSpacing="-0.025em"
                                    >
                                        ₹{formatCroreValue(computedTotalInflow)} cr
                                    </text>
                                </g>

                                {/* Inflow Stock Rows */}
                                {layout.positionedInflowStocks.map(({ stock, dotX, dotY }) => {
                                    const highlighted = isStockHighlighted(stock, hoverTarget);
                                    const symbolApproxW = estimateTickerWidth(stock.symbol, 12.5);

                                    return (
                                        <g
                                            key={stock.symbol}
                                            className="cursor-pointer"
                                            style={{
                                                opacity: hoverTarget ? (highlighted ? 1 : 0.3) : 1,
                                                transition: "opacity 180ms ease",
                                            }}
                                            onMouseMove={(e) =>
                                                updateTooltipPosition(e, {
                                                    type: "stock",
                                                    symbol: stock.symbol,
                                                    sectorId: stock.sectorId,
                                                    direction: stock.direction,
                                                })
                                            }
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                updateTooltipPosition(e, {
                                                    type: "stock",
                                                    symbol: stock.symbol,
                                                    sectorId: stock.sectorId,
                                                    direction: stock.direction,
                                                });
                                            }}
                                            onMouseLeave={clearHover}
                                        >
                                            <rect
                                                x={dotX - 10}
                                                y={dotY - 12}
                                                width={STOCK_VALUE_X - dotX + 18}
                                                height={24}
                                                fill="transparent"
                                            />
                                            <circle cx={dotX} cy={dotY} r={3.5} fill={inflowColor} />
                                            <text
                                                x={STOCK_SYMBOL_X}
                                                y={dotY + 4}
                                                fill={svgTextPrimary}
                                                fontSize="12.5"
                                                fontWeight="800"
                                            >
                                                {stock.symbol}
                                            </text>
                                            {stock.surge && (
                                                <g filter={`url(#${uid}-dot-glow)`}>
                                                    <circle
                                                        cx={STOCK_SYMBOL_X + symbolApproxW + 10}
                                                        cy={dotY - 0.5}
                                                        r={4.2}
                                                        fill={surgeDotGlow}
                                                    />
                                                    <circle
                                                        cx={STOCK_SYMBOL_X + symbolApproxW + 10}
                                                        cy={dotY - 0.5}
                                                        r={2.4}
                                                        fill={surgeDotCore}
                                                    />
                                                </g>
                                            )}
                                            <text
                                                x={STOCK_VALUE_X}
                                                y={dotY + 4}
                                                textAnchor="end"
                                                fill={svgTextSecondary}
                                                fontSize="12"
                                                fontWeight="700"
                                            >
                                                {formatSignedRupee(stock.value, "inflow")} cr
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* OUTFLOW Header & Total */}
                                <g
                                    className="cursor-pointer"
                                    onMouseMove={(e) =>
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "outflow",
                                        })
                                    }
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        updateTooltipPosition(e, {
                                            type: "hub",
                                            direction: "outflow",
                                        });
                                    }}
                                    onMouseLeave={clearHover}
                                >
                                    <circle
                                        cx={STOCK_DOT_X}
                                        cy={layout.outflowHeaderY - 4}
                                        r={3.2}
                                        fill={outflowColor}
                                    />
                                    <text
                                        x={STOCK_DOT_X + 9}
                                        y={layout.outflowHeaderY}
                                        fill={svgTextSecondary}
                                        fontSize="11"
                                        fontWeight="800"
                                        letterSpacing="0.08em"
                                    >
                                        OUTFLOW
                                    </text>
                                    <text
                                        x={STOCK_DOT_X}
                                        y={layout.outflowHeaderY + 30}
                                        fill={svgTextPrimary}
                                        fontSize="25"
                                        fontWeight="800"
                                        letterSpacing="-0.025em"
                                    >
                                        ₹{formatCroreValue(computedTotalOutflow)} cr
                                    </text>
                                </g>

                                {/* Outflow Stock Rows */}
                                {layout.positionedOutflowStocks.map(({ stock, dotX, dotY }) => {
                                    const highlighted = isStockHighlighted(stock, hoverTarget);
                                    const symbolApproxW = estimateTickerWidth(stock.symbol, 12);

                                    return (
                                        <g
                                            key={stock.symbol}
                                            className="cursor-pointer"
                                            style={{
                                                opacity: hoverTarget ? (highlighted ? 1 : 0.3) : 1,
                                                transition: "opacity 180ms ease",
                                            }}
                                            onMouseMove={(e) =>
                                                updateTooltipPosition(e, {
                                                    type: "stock",
                                                    symbol: stock.symbol,
                                                    sectorId: stock.sectorId,
                                                    direction: stock.direction,
                                                })
                                            }
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                updateTooltipPosition(e, {
                                                    type: "stock",
                                                    symbol: stock.symbol,
                                                    sectorId: stock.sectorId,
                                                    direction: stock.direction,
                                                });
                                            }}
                                            onMouseLeave={clearHover}
                                        >
                                            <rect
                                                x={dotX - 10}
                                                y={dotY - 9}
                                                width={STOCK_VALUE_X - dotX + 18}
                                                height={18}
                                                fill="transparent"
                                            />
                                            <circle cx={dotX} cy={dotY} r={3.3} fill={outflowColor} />
                                            <text
                                                x={STOCK_SYMBOL_X}
                                                y={dotY + 4}
                                                fill={svgTextPrimary}
                                                fontSize="12"
                                                fontWeight="800"
                                            >
                                                {stock.symbol}
                                            </text>
                                            {stock.surge && (
                                                <g filter={`url(#${uid}-dot-glow)`}>
                                                    <circle
                                                        cx={STOCK_SYMBOL_X + symbolApproxW + 9}
                                                        cy={dotY - 0.5}
                                                        r={4}
                                                        fill={surgeDotGlow}
                                                    />
                                                    <circle
                                                        cx={STOCK_SYMBOL_X + symbolApproxW + 9}
                                                        cy={dotY - 0.5}
                                                        r={2.3}
                                                        fill={surgeDotCore}
                                                    />
                                                </g>
                                            )}
                                            <text
                                                x={STOCK_VALUE_X}
                                                y={dotY + 4}
                                                textAnchor="end"
                                                fill={svgTextSecondary}
                                                fontSize="12"
                                                fontWeight="700"
                                            >
                                                {formatSignedRupee(stock.value, "outflow")} cr
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* Footer Note */}
                                {footerNote && (
                                    <text
                                        x={STOCK_VALUE_X}
                                        y={SVG_HEIGHT - 6}
                                        textAnchor="end"
                                        fill={svgTextMuted}
                                        fontSize="11"
                                        fontWeight="700"
                                        className="font-mono"
                                    >
                                        {footerNote}
                                    </text>
                                )}
                            </g>
                        </svg>

                        {/* Layer 5: 60fps Canvas Particle Overlay */}
                        <canvas
                            ref={canvasRef}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full"
                        />
                    </div>
                </div>
            )}

            {/* Floating Tooltip */}
            {tooltip && (
                <div
                    role="status"
                    className="pointer-events-none absolute z-20 w-max max-w-[min(260px,calc(100%-24px))] rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 text-xs text-slate-900 shadow-xl backdrop-blur-md dark:border-[#2a3449] dark:bg-[#121722]/95 dark:text-slate-100"
                    style={{
                        left: Math.min(
                            Math.max(12, tooltip.x + 14),
                            Math.max(12, tooltip.containerWidth - 260)
                        ),
                        top: Math.max(12, tooltip.y - 16),
                    }}
                >
                    {tooltip.target.type === "sector" &&
                        (() => {
                            const s = sectorMap.get(tooltip.target.sectorId);
                            if (!s) return null;
                            const net = s.inflow - s.outflow;
                            const netDir: FlowDirection = net >= 0 ? "inflow" : "outflow";
                            return (
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="font-display font-extrabold text-slate-950 dark:text-white">
                                            {s.name} Sector
                                        </span>
                                        {s.surge && (
                                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                                SURGE
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono tabular-nums">
                                        <span className="font-sans font-bold text-slate-500 dark:text-slate-400">
                                            Inflow
                                        </span>
                                        <span className="text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                                            +₹{formatCroreValue(s.inflow)} cr
                                        </span>
                                        <span className="font-sans font-bold text-slate-500 dark:text-slate-400">
                                            Outflow
                                        </span>
                                        <span className="text-right font-extrabold text-rose-600 dark:text-rose-400">
                                            -₹{formatCroreValue(s.outflow)} cr
                                        </span>
                                        <span className="border-t border-slate-100 pt-1 font-sans font-extrabold text-slate-700 dark:border-[#242e42] dark:text-slate-300">
                                            Net Flow
                                        </span>
                                        <span
                                            className={`border-t border-slate-100 pt-1 text-right font-extrabold dark:border-[#242e42] ${
                                                netDir === "inflow"
                                                    ? "text-emerald-700 dark:text-emerald-400"
                                                    : "text-rose-600 dark:text-rose-400"
                                            }`}
                                        >
                                            {formatSignedRupee(net, netDir)} cr
                                        </span>
                                    </div>
                                </div>
                            );
                        })()}

                    {tooltip.target.type === "stock" &&
                        (() => {
                            const st = stockMap.get(tooltip.target.symbol);
                            if (!st) return null;
                            const parentSector = st.sectorId
                                ? sectorMap.get(st.sectorId)?.name
                                : undefined;
                            const isInflow = st.direction === "inflow";
                            return (
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="font-display font-extrabold text-slate-950 dark:text-white">
                                            {st.symbol}
                                        </span>
                                        <span
                                            className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                                isInflow
                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                                                    : "bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300"
                                            }`}
                                        >
                                            {st.direction}
                                        </span>
                                    </div>
                                    {parentSector && (
                                        <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                            Sector: {parentSector}
                                        </div>
                                    )}
                                    <div className="flex items-center justify-between gap-4 pt-0.5 font-mono tabular-nums">
                                        <span className="font-sans font-bold text-slate-500 dark:text-slate-400">
                                            Flow
                                        </span>
                                        <span
                                            className={`font-extrabold ${
                                                isInflow
                                                    ? "text-emerald-700 dark:text-emerald-400"
                                                    : "text-rose-600 dark:text-rose-400"
                                            }`}
                                        >
                                            {formatSignedRupee(st.value, st.direction)} cr
                                        </span>
                                    </div>
                                    {st.surge && (
                                        <div className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400">
                                            ⚡ Volume surge detected
                                        </div>
                                    )}
                                </div>
                            );
                        })()}

                    {tooltip.target.type === "hub" && (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-extrabold text-slate-950 dark:text-white">
                                <span
                                    className={`h-2.5 w-2.5 rounded-full ${
                                        tooltip.target.direction === "inflow"
                                            ? "bg-emerald-600 dark:bg-emerald-400"
                                            : "bg-rose-600 dark:bg-rose-400"
                                    }`}
                                />
                                <span>
                                    Total{" "}
                                    {tooltip.target.direction === "inflow" ? "Inflow" : "Outflow"}
                                </span>
                            </div>
                            <div
                                className={`font-mono text-sm font-extrabold tabular-nums ${
                                    tooltip.target.direction === "inflow"
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                ₹
                                {formatCroreValue(
                                    tooltip.target.direction === "inflow"
                                        ? computedTotalInflow
                                        : computedTotalOutflow
                                )}{" "}
                                cr
                            </div>
                        </div>
                    )}

                    {tooltip.target.type === "link" &&
                        (() => {
                            const l = tooltip.target.link;
                            const isInflow = l.direction === "inflow";
                            const secName = l.sectorId
                                ? sectorMap.get(l.sectorId)?.name
                                : undefined;
                            const routeLabel = isInflow
                                ? l.isRightSide
                                    ? `Inflow → ${l.stockSymbol ?? ""}`
                                    : `${secName ?? "Sector"} → Inflow`
                                : l.isRightSide
                                    ? `${l.stockSymbol ?? ""} → Outflow`
                                    : `Outflow → ${secName ?? "Sector"}`;

                            return (
                                <div className="space-y-1">
                                    <div className="font-display font-extrabold text-slate-950 dark:text-white">
                                        {routeLabel}
                                    </div>
                                    <div className="flex items-center justify-between gap-4 tabular-nums">
                                        <span className="font-bold text-slate-500 dark:text-slate-400">
                                            Direction
                                        </span>
                                        <span
                                            className={`font-extrabold capitalize ${
                                                isInflow
                                                    ? "text-emerald-700 dark:text-emerald-400"
                                                    : "text-rose-600 dark:text-rose-400"
                                            }`}
                                        >
                                            {l.direction}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-4 tabular-nums">
                                        <span className="font-bold text-slate-500 dark:text-slate-400">
                                            Amount
                                        </span>
                                        <span
                                            className={`font-mono font-extrabold ${
                                                isInflow
                                                    ? "text-emerald-700 dark:text-emerald-400"
                                                    : "text-rose-600 dark:text-rose-400"
                                            }`}
                                        >
                                            {formatSignedRupee(l.value, l.direction)} cr
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-4 tabular-nums">
                                        <span className="font-bold text-slate-500 dark:text-slate-400">
                                            Intensity
                                        </span>
                                        <span className="font-mono font-extrabold text-slate-800 dark:text-slate-200">
                                            {Math.round(l.intensity * 100)}%
                                            {l.surge ? " · ⚡ Surge" : ""}
                                        </span>
                                    </div>
                                </div>
                            );
                        })()}
                </div>
            )}
        </section>
    );
}