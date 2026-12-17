/**
 * Types and realistic NSE-style sample data for the MoneyFlowChart visualization.
 * Modeled after institutional/intraday sector-to-stock capital flow dashboards.
 */

export type FlowDirection = "inflow" | "outflow";

export interface SectorFlowItem {
    /** Unique identifier used for linking & hover highlighting */
    id: string;
    /** Display name shown on the left axis (e.g. "Bank", "Pharma") */
    name: string;
    /** Positive inflow magnitude in ₹ Crores */
    inflow: number;
    /** Outflow magnitude in ₹ Crores (stored as positive magnitude) */
    outflow: number;
    /** Highlights the sector with an amber surge marker and glowing bands */
    surge?: boolean;
    /** Normalized volume intensity (0.1 to 1.0) controlling particle speed & density */
    intensity?: number;
}

export interface StockFlowItem {
    /** NSE/stock ticker symbol (e.g. "HDFCBANK") */
    symbol: string;
    /** Parent sector ID used to cross-highlight flows on hover */
    sectorId?: string;
    /** Whether the stock is a net inflow or outflow leader */
    direction: FlowDirection;
    /** Positive magnitude of flow in ₹ Crores */
    value: number;
    /** Highlights the stock with a surge marker and glowing link */
    surge?: boolean;
    /** Normalized volume intensity (0.1 to 1.0) controlling particle speed & density */
    intensity?: number;
}

export interface MoneyFlowLink {
    id: string;
    /** Node ID: e.g. "sector:bank:in", "hub:inflow", "hub:outflow", or "stock:HDFCBANK" */
    source: string;
    /** Target node ID */
    target: string;
    /** Flow magnitude in ₹ Crores */
    value: number;
    direction: FlowDirection;
    /** Normalized volume intensity (0.1 to 1.0) */
    intensity?: number;
    /** Enables soft amber/luminous surge glow along this ribbon */
    surge?: boolean;
    /** Optional parent sector ID for end-to-end hover highlighting */
    sectorId?: string;
}

export interface MoneyFlowData {
    sectors: SectorFlowItem[];
    stocks: StockFlowItem[];
    links: MoneyFlowLink[];
    totalInflow?: number;
    totalOutflow?: number;
    badgeLabel?: string;
    footerNote?: string;
}

/** Hub node IDs used by the two-part central vertical bar */
export const HUB_INFLOW_ID = "hub:inflow";
export const HUB_OUTFLOW_ID = "hub:outflow";

/**
 * Helper to derive Sankey links cleanly from a list of sectors and stocks.
 * Connects every active sector inflow/outflow to the central INFLOW/OUTFLOW hubs,
 * and connects the hubs out to each individual stock on the right.
 */
export function buildMoneyFlowLinks(
    sectors: SectorFlowItem[],
    stocks: StockFlowItem[]
): MoneyFlowLink[] {
    const links: MoneyFlowLink[] = [];

    for (const sector of sectors) {
        const baseIntensity = sector.intensity ?? 0.5;

        if (sector.inflow > 0) {
            links.push({
                id: `link-${sector.id}-inflow`,
                source: `sector:${sector.id}:in`,
                target: HUB_INFLOW_ID,
                value: sector.inflow,
                direction: "inflow",
                intensity: Math.min(1, Math.max(0.15, baseIntensity)),
                surge: Boolean(sector.surge),
                sectorId: sector.id,
            });
        }

        if (sector.outflow > 0) {
            links.push({
                id: `link-${sector.id}-outflow`,
                source: `sector:${sector.id}:out`,
                target: HUB_OUTFLOW_ID,
                value: sector.outflow,
                direction: "outflow",
                intensity: Math.min(1, Math.max(0.15, baseIntensity * 0.72)),
                surge: false,
                sectorId: sector.id,
            });
        }
    }

    for (const stock of stocks) {
        const hubId =
            stock.direction === "inflow" ? HUB_INFLOW_ID : HUB_OUTFLOW_ID;
        links.push({
            id: `link-stock-${stock.symbol}`,
            source: hubId,
            target: `stock:${stock.symbol}`,
            value: stock.value,
            direction: stock.direction,
            intensity: stock.intensity ?? (stock.surge ? 0.85 : 0.58),
            surge: Boolean(stock.surge),
            sectorId: stock.sectorId,
        });
    }

    return links;
}

/**
 * 23 sectors matching the exact order and ₹ values shown in the reference dashboard.
 */
export const MONEY_FLOW_SECTORS: SectorFlowItem[] = [
    { id: "bank", name: "Bank", inflow: 6851, outflow: 208, intensity: 0.96 },
    { id: "pharma", name: "Pharma", inflow: 5419, outflow: 562, surge: true, intensity: 0.94 },
    { id: "psu-bank", name: "PSU Bank", inflow: 3052, outflow: 0, intensity: 0.80 },
    { id: "auto", name: "Auto", inflow: 1838, outflow: 803, intensity: 0.66 },
    { id: "infra", name: "Infra", inflow: 1688, outflow: 43, intensity: 0.62 },
    { id: "consumer", name: "Consumer", inflow: 1976, outflow: 868, intensity: 0.68 },
    { id: "defence", name: "Defence", inflow: 1555, outflow: 361, surge: true, intensity: 0.82 },
    { id: "nbfc", name: "NBFC", inflow: 2822, outflow: 1002, intensity: 0.78 },
    { id: "oil-gas", name: "Oil & gas", inflow: 1300, outflow: 533, intensity: 0.56 },
    { id: "cap-mkts", name: "Cap mkts", inflow: 713, outflow: 212, intensity: 0.44 },
    { id: "power", name: "Power", inflow: 749, outflow: 531, intensity: 0.48 },
    { id: "realty", name: "Realty", inflow: 341, outflow: 115, intensity: 0.36 },
    { id: "chem", name: "Chem", inflow: 617, outflow: 340, intensity: 0.42 },
    { id: "fmcg", name: "FMCG", inflow: 1161, outflow: 423, intensity: 0.52 },
    { id: "insurance", name: "Insurance", inflow: 196, outflow: 184, intensity: 0.30 },
    { id: "new-age", name: "New-age", inflow: 780, outflow: 552, intensity: 0.46 },
    { id: "others", name: "Others", inflow: 0, outflow: 6, intensity: 0.18 },
    { id: "logistics", name: "Logistics", inflow: 123, outflow: 308, intensity: 0.32 },
    { id: "metal", name: "Metal", inflow: 876, outflow: 959, intensity: 0.55 },
    { id: "telecom", name: "Telecom", inflow: 90, outflow: 802, intensity: 0.45 },
    { id: "cement", name: "Cement", inflow: 8, outflow: 668, intensity: 0.40 },
    { id: "it", name: "IT", inflow: 475, outflow: 1569, intensity: 0.64 },
    { id: "cap-goods", name: "Cap goods", inflow: 1408, outflow: 2201, intensity: 0.74 },
];

/**
 * Top inflow and outflow individual stocks on the right side.
 */
export const MONEY_FLOW_STOCKS: StockFlowItem[] = [
    // Top INFLOW stocks
    { symbol: "HDFCBANK", sectorId: "bank", direction: "inflow", value: 4647, intensity: 0.92 },
    { symbol: "ICICIBANK", sectorId: "bank", direction: "inflow", value: 4234, intensity: 0.88 },
    { symbol: "DIVISLAB", sectorId: "pharma", direction: "inflow", value: 2024, surge: true, intensity: 0.86 },
    { symbol: "SBIN", sectorId: "psu-bank", direction: "inflow", value: 1955, intensity: 0.74 },
    { symbol: "DATAPATTNS", sectorId: "defence", direction: "inflow", value: 1038, surge: true, intensity: 0.84 },
    { symbol: "SAILIFE", sectorId: "pharma", direction: "inflow", value: 1333, surge: true, intensity: 0.85 },
    { symbol: "LT", sectorId: "infra", direction: "inflow", value: 1411, intensity: 0.70 },
    { symbol: "LAURUSLABS", sectorId: "pharma", direction: "inflow", value: 800, intensity: 0.62 },

    // Top OUTFLOW stocks
    { symbol: "TATASTEEL", sectorId: "metal", direction: "outflow", value: 707, intensity: 0.65 },
    { symbol: "FINCABLES", sectorId: "cap-goods", direction: "outflow", value: 946, surge: true, intensity: 0.82 },
    { symbol: "BAJFINANCE", sectorId: "nbfc", direction: "outflow", value: 700, intensity: 0.64 },
    { symbol: "TDPOWERSYS", sectorId: "cap-goods", direction: "outflow", value: 633, surge: true, intensity: 0.78 },
    { symbol: "INFY", sectorId: "it", direction: "outflow", value: 368, intensity: 0.54 },
    { symbol: "ITC", sectorId: "fmcg", direction: "outflow", value: 379, intensity: 0.52 },
    { symbol: "HCLTECH", sectorId: "it", direction: "outflow", value: 305, intensity: 0.48 },
    { symbol: "SUNPHARMA", sectorId: "pharma", direction: "outflow", value: 358, intensity: 0.56 },
];

export const MONEY_FLOW_LINKS: MoneyFlowLink[] = buildMoneyFlowLinks(
    MONEY_FLOW_SECTORS,
    MONEY_FLOW_STOCKS
);

export const MONEY_FLOW_SAMPLE_DATA: MoneyFlowData = {
    sectors: MONEY_FLOW_SECTORS,
    stocks: MONEY_FLOW_STOCKS,
    links: MONEY_FLOW_LINKS,
    totalInflow: 45309,
    totalOutflow: 14804,
    badgeLabel: "Example",
    footerNote: "Example data",
};