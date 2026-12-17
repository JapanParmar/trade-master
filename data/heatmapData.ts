/**
 * Types, market cap baselines, and S&P 500 reference dataset
 * for the TradingView-style Treemap Heatmap.
 */

export type HeatmapSizeBy =
    | "marketCap"
    | "turnover"
    | "volume"
    | "rvol";

export type HeatmapColorBy = "performance" | "rvol";
export type HeatmapGroupBy = "sector" | "none";
export type HeatmapUniverse = "nse-live" | "sp500-demo";

export interface HeatmapStockItem {
    id: string;
    symbol: string;
    name?: string;
    sectorId: string;
    sectorName: string;
    /** Latest traded price */
    price: number;
    /** Intraday percentage change */
    changePercent: number;
    /** Market cap (₹ Crores for NSE, $ Billions for US demo) */
    marketCap: number;
    /** Traded volume */
    volume: number;
    /** 20-day average volume */
    avgVolume: number;
    /** Volume × Price turnover (₹ Crores for NSE, $ Millions for US demo) */
    turnover: number;
    /** Relative volume (volume / avgVolume) */
    rvol: number;
    /** Accent color for circular monogram badge */
    badgeColor: string;
}

/**
 * Approximate NSE market capitalizations (₹ Crores) so "Market cap" sizing
 * produces realistic TradingView block proportions for the 45 live NSE tickers.
 */
export const NSE_MARKET_CAP_CR: Record<string, number> = {
    RELIANCE: 1920000,
    TCS: 1450000,
    HDFCBANK: 1320000,
    BHARTIARTL: 980000,
    ICICIBANK: 910000,
    INFY: 760000,
    SBIN: 710000,
    HINDUNILVR: 560000,
    ITC: 590000,
    LT: 495000,
    HCLTECH: 485000,
    BAJFINANCE: 445000,
    SUNPHARMA: 430000,
    MARUTI: 390000,
    KOTAKBANK: 365000,
    AXISBANK: 355000,
    "M&M": 345000,
    NTPC: 360000,
    ULTRACEMCO: 325000,
    TITAN: 310000,
    ONGC: 320000,
    HAL: 295000,
    POWERGRID: 285000,
    JSWSTEEL: 240000,
    TRENT: 225000,
    SIEMENS: 245000,
    ETERNAL: 235000,
    BEL: 215000,
    TATASTEEL: 195000,
    DLF: 205000,
    INDIGO: 180000,
    JIOFIN: 195000,
    DIVISLAB: 165000,
    SBILIFE: 160000,
    PIDILITIND: 155000,
    BANKBARODA: 135000,
    BSE: 78000,
    PAYTM: 52000,
    CDSL: 34000,
    LAURUSLABS: 32000,
    DELHIVERY: 28000,
    FINCABLES: 19000,
    SAILIFE: 15500,
    DATAPATTNS: 14500,
    TDPOWERSYS: 7200,
};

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

/**
 * S&P 500 demo dataset modeled after the TradingView Stock Heatmap screenshot.
 */
export const SP500_HEATMAP_SAMPLE: HeatmapStockItem[] = [
    // Electronic Technology
    { id: "AAPL", symbol: "AAPL", name: "Apple Inc.", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 193.97, changePercent: 1.56, marketCap: 3050, volume: 85000000, avgVolume: 58000000, turnover: 16487, rvol: 1.47, badgeColor: "#111827" },
    { id: "NVDA", symbol: "NVDA", name: "NVIDIA Corp.", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 423.02, changePercent: 3.53, marketCap: 1045, volume: 51000000, avgVolume: 44000000, turnover: 21574, rvol: 1.16, badgeColor: "#76b900" },
    { id: "AVGO", symbol: "AVGO", name: "Broadcom Inc.", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 867.43, changePercent: 0.52, marketCap: 361, volume: 3200000, avgVolume: 2800000, turnover: 2775, rvol: 1.14, badgeColor: "#cc092f" },
    { id: "AMD", symbol: "AMD", name: "Advanced Micro Devices", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 113.91, changePercent: 2.61, marketCap: 183, volume: 61000000, avgVolume: 54000000, turnover: 6948, rvol: 1.13, badgeColor: "#0f172a" },
    { id: "TXN", symbol: "TXN", name: "Texas Instruments", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 180.02, changePercent: 1.53, marketCap: 163, volume: 5200000, avgVolume: 4800000, turnover: 936, rvol: 1.08, badgeColor: "#b91c1c" },
    { id: "LMT", symbol: "LMT", name: "Lockheed Martin", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 460.38, changePercent: 0.50, marketCap: 117, volume: 1100000, avgVolume: 1200000, turnover: 506, rvol: 0.92, badgeColor: "#1d4ed8" },
    { id: "QCOM", symbol: "QCOM", name: "Qualcomm Inc.", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 119.04, changePercent: 0.29, marketCap: 133, volume: 7800000, avgVolume: 8200000, turnover: 928, rvol: 0.95, badgeColor: "#3253dc" },
    { id: "INTC", symbol: "INTC", name: "Intel Corp.", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 33.44, changePercent: 0.11, marketCap: 140, volume: 36000000, avgVolume: 38000000, turnover: 1204, rvol: 0.95, badgeColor: "#0068b5" },
    { id: "RTX", symbol: "RTX", name: "RTX Corp.", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 97.96, changePercent: 0.47, marketCap: 143, volume: 4200000, avgVolume: 4400000, turnover: 411, rvol: 0.95, badgeColor: "#dc2626" },
    { id: "AMAT", symbol: "AMAT", name: "Applied Materials", sectorId: "elec-tech", sectorName: "Electronic Technology", price: 144.54, changePercent: 2.54, marketCap: 121, volume: 5800000, avgVolume: 5100000, turnover: 838, rvol: 1.14, badgeColor: "#0284c7" },

    // Technology Services
    { id: "MSFT", symbol: "MSFT", name: "Microsoft Corp.", sectorId: "tech-svc", sectorName: "Technology Services", price: 340.54, changePercent: 1.64, marketCap: 2532, volume: 26800000, avgVolume: 23000000, turnover: 9126, rvol: 1.17, badgeColor: "#00a4ef" },
    { id: "GOOGL", symbol: "GOOGL", name: "Alphabet Inc.", sectorId: "tech-svc", sectorName: "Technology Services", price: 119.70, changePercent: 0.48, marketCap: 1518, volume: 29500000, avgVolume: 28000000, turnover: 3531, rvol: 1.05, badgeColor: "#4285f4" },
    { id: "META", symbol: "META", name: "Meta Platforms", sectorId: "tech-svc", sectorName: "Technology Services", price: 286.98, changePercent: 2.39, marketCap: 735, volume: 19400000, avgVolume: 18500000, turnover: 5567, rvol: 1.05, badgeColor: "#0668e1" },
    { id: "ORCL", symbol: "ORCL", name: "Oracle Corp.", sectorId: "tech-svc", sectorName: "Technology Services", price: 119.09, changePercent: 1.72, marketCap: 322, volume: 9100000, avgVolume: 8800000, turnover: 1084, rvol: 1.03, badgeColor: "#c74634" },
    { id: "ADBE", symbol: "ADBE", name: "Adobe Inc.", sectorId: "tech-svc", sectorName: "Technology Services", price: 488.99, changePercent: 1.51, marketCap: 224, volume: 2900000, avgVolume: 2700000, turnover: 1418, rvol: 1.07, badgeColor: "#ff0000" },
    { id: "CSCO", symbol: "CSCO", name: "Cisco Systems", sectorId: "tech-svc", sectorName: "Technology Services", price: 51.74, changePercent: 0.92, marketCap: 211, volume: 16400000, avgVolume: 17000000, turnover: 848, rvol: 0.96, badgeColor: "#049fd9" },
    { id: "CRM", symbol: "CRM", name: "Salesforce Inc.", sectorId: "tech-svc", sectorName: "Technology Services", price: 211.26, changePercent: 1.04, marketCap: 205, volume: 4800000, avgVolume: 5200000, turnover: 1014, rvol: 0.92, badgeColor: "#00a1e0" },
    { id: "ACN", symbol: "ACN", name: "Accenture plc", sectorId: "tech-svc", sectorName: "Technology Services", price: 308.58, changePercent: 0.66, marketCap: 194, volume: 2100000, avgVolume: 2200000, turnover: 648, rvol: 0.95, badgeColor: "#a100ff" },
    { id: "NFLX", symbol: "NFLX", name: "Netflix Inc.", sectorId: "tech-svc", sectorName: "Technology Services", price: 440.49, changePercent: 2.93, marketCap: 195, volume: 7200000, avgVolume: 5800000, turnover: 3171, rvol: 1.24, badgeColor: "#e50914" },
    { id: "INTU", symbol: "INTU", name: "Intuit Inc.", sectorId: "tech-svc", sectorName: "Technology Services", price: 458.19, changePercent: 0.71, marketCap: 128, volume: 1400000, avgVolume: 1500000, turnover: 641, rvol: 0.93, badgeColor: "#2ca01c" },
    { id: "IBM", symbol: "IBM", name: "IBM Corp.", sectorId: "tech-svc", sectorName: "Technology Services", price: 133.81, changePercent: -0.28, marketCap: 121, volume: 3900000, avgVolume: 4100000, turnover: 522, rvol: 0.95, badgeColor: "#1f70c1" },
    { id: "NOW", symbol: "NOW", name: "ServiceNow", sectorId: "tech-svc", sectorName: "Technology Services", price: 561.97, changePercent: 2.81, marketCap: 114, volume: 1600000, avgVolume: 1300000, turnover: 899, rvol: 1.23, badgeColor: "#81b5a1" },

    // Finance
    { id: "BRK.B", symbol: "BRK.B", name: "Berkshire Hathaway", sectorId: "finance", sectorName: "Finance", price: 341.00, changePercent: 1.05, marketCap: 741, volume: 3800000, avgVolume: 3500000, turnover: 1295, rvol: 1.09, badgeColor: "#1e3a8a" },
    { id: "JPM", symbol: "JPM", name: "JPMorgan Chase", sectorId: "finance", sectorName: "Finance", price: 145.44, changePercent: 1.42, marketCap: 425, volume: 11200000, avgVolume: 10500000, turnover: 1629, rvol: 1.07, badgeColor: "#0f172a" },
    { id: "BAC", symbol: "BAC", name: "Bank of America", sectorId: "finance", sectorName: "Finance", price: 28.69, changePercent: 0.75, marketCap: 229, volume: 38000000, avgVolume: 41000000, turnover: 1090, rvol: 0.93, badgeColor: "#dc2626" },
    { id: "WFC", symbol: "WFC", name: "Wells Fargo", sectorId: "finance", sectorName: "Finance", price: 42.68, changePercent: -0.86, marketCap: 158, volume: 19200000, avgVolume: 18000000, turnover: 819, rvol: 1.07, badgeColor: "#d71e28" },
    { id: "MS", symbol: "MS", name: "Morgan Stanley", sectorId: "finance", sectorName: "Finance", price: 85.40, changePercent: 0.72, marketCap: 142, volume: 6500000, avgVolume: 6800000, turnover: 555, rvol: 0.96, badgeColor: "#1e293b" },
    { id: "GS", symbol: "GS", name: "Goldman Sachs", sectorId: "finance", sectorName: "Finance", price: 322.54, changePercent: -0.62, marketCap: 107, volume: 2200000, avgVolume: 2400000, turnover: 710, rvol: 0.92, badgeColor: "#38bdf8" },
    { id: "BLK", symbol: "BLK", name: "BlackRock", sectorId: "finance", sectorName: "Finance", price: 691.14, changePercent: 0.84, marketCap: 103, volume: 610000, avgVolume: 640000, turnover: 421, rvol: 0.95, badgeColor: "#0f172a" },
    { id: "AXP", symbol: "AXP", name: "American Express", sectorId: "finance", sectorName: "Finance", price: 174.20, changePercent: 1.07, marketCap: 129, volume: 3200000, avgVolume: 3100000, turnover: 557, rvol: 1.03, badgeColor: "#006fcf" },

    // Health Technology
    { id: "LLY", symbol: "LLY", name: "Eli Lilly", sectorId: "health-tech", sectorName: "Health Technology", price: 468.98, changePercent: 0.65, marketCap: 445, volume: 3100000, avgVolume: 3200000, turnover: 1453, rvol: 0.97, badgeColor: "#d52b1e" },
    { id: "JNJ", symbol: "JNJ", name: "Johnson & Johnson", sectorId: "health-tech", sectorName: "Health Technology", price: 165.52, changePercent: 0.56, marketCap: 430, volume: 6900000, avgVolume: 7100000, turnover: 1142, rvol: 0.97, badgeColor: "#ca1f27" },
    { id: "MRK", symbol: "MRK", name: "Merck & Co.", sectorId: "health-tech", sectorName: "Health Technology", price: 115.39, changePercent: 0.95, marketCap: 292, volume: 7500000, avgVolume: 7900000, turnover: 865, rvol: 0.95, badgeColor: "#00857c" },
    { id: "ABBV", symbol: "ABBV", name: "AbbVie Inc.", sectorId: "health-tech", sectorName: "Health Technology", price: 134.73, changePercent: 1.22, marketCap: 238, volume: 5400000, avgVolume: 5600000, turnover: 727, rvol: 0.96, badgeColor: "#071d49" },
    { id: "PFE", symbol: "PFE", name: "Pfizer Inc.", sectorId: "health-tech", sectorName: "Health Technology", price: 36.68, changePercent: 0.79, marketCap: 207, volume: 22000000, avgVolume: 24000000, turnover: 807, rvol: 0.92, badgeColor: "#0093d0" },
    { id: "TMO", symbol: "TMO", name: "Thermo Fisher", sectorId: "health-tech", sectorName: "Health Technology", price: 521.75, changePercent: 1.43, marketCap: 201, volume: 1500000, avgVolume: 1400000, turnover: 782, rvol: 1.07, badgeColor: "#ee3124" },
    { id: "ABT", symbol: "ABT", name: "Abbott Labs", sectorId: "health-tech", sectorName: "Health Technology", price: 109.02, changePercent: 1.24, marketCap: 189, volume: 4800000, avgVolume: 5000000, turnover: 523, rvol: 0.96, badgeColor: "#009cde" },
    { id: "DHR", symbol: "DHR", name: "Danaher Corp.", sectorId: "health-tech", sectorName: "Health Technology", price: 240.00, changePercent: 0.96, marketCap: 177, volume: 2900000, avgVolume: 3100000, turnover: 696, rvol: 0.94, badgeColor: "#0f4c81" },

    // Retail Trade
    { id: "AMZN", symbol: "AMZN", name: "Amazon.com Inc.", sectorId: "retail", sectorName: "Retail Trade", price: 130.36, changePercent: 1.84, marketCap: 1337, volume: 54000000, avgVolume: 52000000, turnover: 7039, rvol: 1.04, badgeColor: "#ff9900" },
    { id: "WMT", symbol: "WMT", name: "Walmart Inc.", sectorId: "retail", sectorName: "Retail Trade", price: 157.18, changePercent: 1.49, marketCap: 423, volume: 5800000, avgVolume: 5900000, turnover: 911, rvol: 0.98, badgeColor: "#0071ce" },
    { id: "HD", symbol: "HD", name: "Home Depot", sectorId: "retail", sectorName: "Retail Trade", price: 310.64, changePercent: 0.63, marketCap: 312, volume: 3600000, avgVolume: 3700000, turnover: 1118, rvol: 0.97, badgeColor: "#f96302" },
    { id: "COST", symbol: "COST", name: "Costco Wholesale", sectorId: "retail", sectorName: "Retail Trade", price: 538.38, changePercent: 1.01, marketCap: 238, volume: 1900000, avgVolume: 2000000, turnover: 1022, rvol: 0.95, badgeColor: "#e31837" },
    { id: "LOW", symbol: "LOW", name: "Lowe's Companies", sectorId: "retail", sectorName: "Retail Trade", price: 225.70, changePercent: 0.97, marketCap: 133, volume: 2500000, avgVolume: 2700000, turnover: 564, rvol: 0.93, badgeColor: "#004990" },

    // Consumer Non-Durables
    { id: "PG", symbol: "PG", name: "Procter & Gamble", sectorId: "cons-nondur", sectorName: "Consumer Non-Durables", price: 151.74, changePercent: 1.19, marketCap: 357, volume: 5900000, avgVolume: 6100000, turnover: 895, rvol: 0.97, badgeColor: "#003da5" },
    { id: "KO", symbol: "KO", name: "Coca-Cola Co.", sectorId: "cons-nondur", sectorName: "Consumer Non-Durables", price: 60.22, changePercent: 0.12, marketCap: 260, volume: 13200000, avgVolume: 13500000, turnover: 795, rvol: 0.98, badgeColor: "#f40009" },
    { id: "PEP", symbol: "PEP", name: "PepsiCo Inc.", sectorId: "cons-nondur", sectorName: "Consumer Non-Durables", price: 185.22, changePercent: 0.60, marketCap: 255, volume: 4200000, avgVolume: 4400000, turnover: 778, rvol: 0.95, badgeColor: "#004b93" },
    { id: "NKE", symbol: "NKE", name: "Nike Inc.", sectorId: "cons-nondur", sectorName: "Consumer Non-Durables", price: 110.37, changePercent: -2.68, marketCap: 170, volume: 29000000, avgVolume: 9800000, turnover: 3200, rvol: 2.96, badgeColor: "#111827" },
    { id: "PM", symbol: "PM", name: "Philip Morris", sectorId: "cons-nondur", sectorName: "Consumer Non-Durables", price: 97.62, changePercent: 0.06, marketCap: 151, volume: 3800000, avgVolume: 4000000, turnover: 371, rvol: 0.95, badgeColor: "#1e3a8a" },

    // Consumer Durables
    { id: "TSLA", symbol: "TSLA", name: "Tesla Inc.", sectorId: "cons-dur", sectorName: "Consumer Durables", price: 261.77, changePercent: 2.40, marketCap: 829, volume: 112000000, avgVolume: 105000000, turnover: 29318, rvol: 1.07, badgeColor: "#cc0000" },

    // Commercial Services
    { id: "V", symbol: "V", name: "Visa Inc.", sectorId: "comm-svc", sectorName: "Commercial Services", price: 237.48, changePercent: 1.23, marketCap: 492, volume: 5600000, avgVolume: 5900000, turnover: 1330, rvol: 0.95, badgeColor: "#1a1f71" },
    { id: "MA", symbol: "MA", name: "Mastercard Inc.", sectorId: "comm-svc", sectorName: "Commercial Services", price: 393.30, changePercent: 0.86, marketCap: 372, volume: 2600000, avgVolume: 2700000, turnover: 1022, rvol: 0.96, badgeColor: "#eb001b" },

    // Energy Minerals
    { id: "XOM", symbol: "XOM", name: "Exxon Mobil", sectorId: "energy", sectorName: "Energy Minerals", price: 107.25, changePercent: 0.77, marketCap: 433, volume: 14500000, avgVolume: 15000000, turnover: 1555, rvol: 0.97, badgeColor: "#ed1b2d" },
    { id: "CVX", symbol: "CVX", name: "Chevron Corp.", sectorId: "energy", sectorName: "Energy Minerals", price: 157.35, changePercent: 0.65, marketCap: 296, volume: 6800000, avgVolume: 7100000, turnover: 1070, rvol: 0.96, badgeColor: "#0066b2" },

    // Health Services
    { id: "UNH", symbol: "UNH", name: "UnitedHealth Group", sectorId: "health-svc", sectorName: "Health Services", price: 480.64, changePercent: 0.63, marketCap: 447, volume: 3200000, avgVolume: 3300000, turnover: 1538, rvol: 0.97, badgeColor: "#002677" },

    // Consumer Services
    { id: "MCD", symbol: "MCD", name: "McDonald's Corp.", sectorId: "cons-svc", sectorName: "Consumer Services", price: 298.41, changePercent: 0.67, marketCap: 217, volume: 2400000, avgVolume: 2600000, turnover: 716, rvol: 0.92, badgeColor: "#ffc72c" },
    { id: "DIS", symbol: "DIS", name: "Walt Disney Co.", sectorId: "cons-svc", sectorName: "Consumer Services", price: 89.28, changePercent: -0.04, marketCap: 163, volume: 11500000, avgVolume: 12000000, turnover: 1026, rvol: 0.96, badgeColor: "#113ccf" },
    { id: "SBUX", symbol: "SBUX", name: "Starbucks Corp.", sectorId: "cons-svc", sectorName: "Consumer Services", price: 99.06, changePercent: 0.31, marketCap: 113, volume: 5100000, avgVolume: 5500000, turnover: 505, rvol: 0.93, badgeColor: "#00704a" },

    // Communications
    { id: "TMUS", symbol: "TMUS", name: "T-Mobile US", sectorId: "comms", sectorName: "Communications", price: 138.90, changePercent: 1.36, marketCap: 165, volume: 4900000, avgVolume: 5200000, turnover: 680, rvol: 0.94, badgeColor: "#e20074" },
    { id: "VZ", symbol: "VZ", name: "Verizon Comm.", sectorId: "comms", sectorName: "Communications", price: 37.19, changePercent: -0.04, marketCap: 156, volume: 18000000, avgVolume: 19000000, turnover: 669, rvol: 0.95, badgeColor: "#cd040b" },

    // Producer Manufacturing
    { id: "CAT", symbol: "CAT", name: "Caterpillar Inc.", sectorId: "prod-mfg", sectorName: "Producer Manufacturing", price: 246.05, changePercent: 0.81, marketCap: 126, volume: 2600000, avgVolume: 2700000, turnover: 639, rvol: 0.96, badgeColor: "#ffcd11" },
    { id: "GE", symbol: "GE", name: "GE Aerospace", sectorId: "prod-mfg", sectorName: "Producer Manufacturing", price: 109.85, changePercent: 1.88, marketCap: 119, volume: 4800000, avgVolume: 4600000, turnover: 527, rvol: 1.04, badgeColor: "#005eb8" },

    // Process Industries & Transportation & Utilities
    { id: "LIN", symbol: "LIN", name: "Linde plc", sectorId: "proc-ind", sectorName: "Process Industries", price: 381.08, changePercent: 0.37, marketCap: 186, volume: 1400000, avgVolume: 1500000, turnover: 533, rvol: 0.93, badgeColor: "#006fb9" },
    { id: "NEE", symbol: "NEE", name: "NextEra Energy", sectorId: "utilities", sectorName: "Utilities", price: 74.20, changePercent: 1.23, marketCap: 150, volume: 7800000, avgVolume: 8000000, turnover: 578, rvol: 0.98, badgeColor: "#0072ce" },
    { id: "UPS", symbol: "UPS", name: "United Parcel Service", sectorId: "transport", sectorName: "Transportation", price: 179.25, changePercent: -0.03, marketCap: 154, volume: 2800000, avgVolume: 3000000, turnover: 502, rvol: 0.93, badgeColor: "#351c15" },
];