export type HeatmapSizeBy = "turnover" | "volume" | "rvol" | "liquidity";
export type HeatmapColorBy = "performance" | "rvol";
export type HeatmapGroupBy = "sector" | "none";

export interface HeatmapStockItem {
    id: string;
    symbol: string;
    name?: string;
    sectorId: string;
    sectorName: string;
    price: number;
    changePercent: number;
    /** 20-day average daily turnover (₹ Crores) used for Liquidity sizing */
    marketCap: number;
    volume: number;
    avgVolume: number;
    turnover: number;
    rvol: number;
    badgeColor: string;
}

const SECTOR_BADGE_COLORS: Record<string, string> = {
    bank: "#2563eb",
    pharma: "#0ea5e9",
    "psu-bank": "#1d4ed8",
    auto: "#7c3aed",
    infra: "#d97706",
    consumer: "#ec4899",
    defence: "#4f46e5",
    nbfc: "#6366f1",
    "oil-gas": "#ea580c",
    "cap-mkts": "#0284c7",
    power: "#eab308",
    realty: "#14b8a6",
    chem: "#8b5cf6",
    fmcg: "#16a34a",
    insurance: "#0d9488",
    "new-age": "#f43f5e",
    others: "#64748b",
    logistics: "#f97316",
    metal: "#475569",
    telecom: "#dc2626",
    cement: "#78716c",
    it: "#06b6d4",
    "cap-goods": "#3b82f6",
};

export function getSectorBadgeColor(sectorId: string): string {
    return SECTOR_BADGE_COLORS[sectorId] ?? "#3b82f6";
}
