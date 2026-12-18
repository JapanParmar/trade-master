export type FlowDirection = "inflow" | "outflow";

export interface SectorFlowItem {
    id: string;
    name: string;
    inflow: number;
    outflow: number;
    surge?: boolean;
    intensity?: number;
}

export interface StockFlowItem {
    symbol: string;
    sectorId?: string;
    direction: FlowDirection;
    value: number;
    surge?: boolean;
    intensity?: number;
}

export interface MoneyFlowLink {
    id: string;
    source: string;
    target: string;
    value: number;
    direction: FlowDirection;
    intensity?: number;
    surge?: boolean;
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

export const HUB_INFLOW_ID = "hub:inflow";
export const HUB_OUTFLOW_ID = "hub:outflow";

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
