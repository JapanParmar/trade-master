/**
 * Yahoo Finance free WebSocket (wss://streamer.finance.yahoo.com) + REST v8 chart
 * integration helpers for live NSE Money Flow visualization.
 */

import type { SectorFlowItem, StockFlowItem } from "@/data/moneyFlowData";

export interface NseUniverseEntry {
    /** Yahoo Finance symbol with .NS suffix (e.g. "HDFCBANK.NS") */
    yahooSymbol: string;
    /** Clean NSE ticker shown on chart (e.g. "HDFCBANK") */
    symbol: string;
    sectorId: string;
    sectorName: string;
}

export interface YahooQuoteSnapshot {
    yahooSymbol: string;
    symbol: string;
    sectorId: string;
    sectorName: string;
    price: number;
    previousClose: number;
    change: number;
    changePercent: number;
    dayVolume: number;
    avgVolume20d: number;
    /** Live buy/sell turnover accumulated from WebSocket tick deltas (₹ Crores) */
    liveBuyCr: number;
    liveSellCr: number;
    lastUpdatedMs: number;
}

export interface DecodedYahooPricing {
    id?: string;
    price?: number;
    time?: number;
    changePercent?: number;
    dayVolume?: number;
    change?: number;
    previousClose?: number;
    lastSize?: number;
}

/**
 * Representative liquid NSE equities grouped across the 23 sectors.
 * Covers major Nifty / Midcap names including all reference stocks.
 */
export const NSE_FLOW_UNIVERSE: NseUniverseEntry[] = [
    // Bank
    { yahooSymbol: "HDFCBANK.NS", symbol: "HDFCBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "ICICIBANK.NS", symbol: "ICICIBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "AXISBANK.NS", symbol: "AXISBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "KOTAKBANK.NS", symbol: "KOTAKBANK", sectorId: "bank", sectorName: "Bank" },

    // Pharma
    { yahooSymbol: "DIVISLAB.NS", symbol: "DIVISLAB", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "SUNPHARMA.NS", symbol: "SUNPHARMA", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "LAURUSLABS.NS", symbol: "LAURUSLABS", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "SAILIFE.NS", symbol: "SAILIFE", sectorId: "pharma", sectorName: "Pharma" },

    // PSU Bank
    { yahooSymbol: "SBIN.NS", symbol: "SBIN", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "BANKBARODA.NS", symbol: "BANKBARODA", sectorId: "psu-bank", sectorName: "PSU Bank" },

    // Auto
    { yahooSymbol: "MARUTI.NS", symbol: "MARUTI", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "M&M.NS", symbol: "M&M", sectorId: "auto", sectorName: "Auto" },

    // Infra
    { yahooSymbol: "LT.NS", symbol: "LT", sectorId: "infra", sectorName: "Infra" },

    // Consumer
    { yahooSymbol: "TITAN.NS", symbol: "TITAN", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "TRENT.NS", symbol: "TRENT", sectorId: "consumer", sectorName: "Consumer" },

    // Defence
    { yahooSymbol: "DATAPATTNS.NS", symbol: "DATAPATTNS", sectorId: "defence", sectorName: "Defence" },
    { yahooSymbol: "HAL.NS", symbol: "HAL", sectorId: "defence", sectorName: "Defence" },
    { yahooSymbol: "BEL.NS", symbol: "BEL", sectorId: "defence", sectorName: "Defence" },

    // NBFC
    { yahooSymbol: "BAJFINANCE.NS", symbol: "BAJFINANCE", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "JIOFIN.NS", symbol: "JIOFIN", sectorId: "nbfc", sectorName: "NBFC" },

    // Oil & gas
    { yahooSymbol: "RELIANCE.NS", symbol: "RELIANCE", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "ONGC.NS", symbol: "ONGC", sectorId: "oil-gas", sectorName: "Oil & gas" },

    // Cap mkts
    { yahooSymbol: "BSE.NS", symbol: "BSE", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "CDSL.NS", symbol: "CDSL", sectorId: "cap-mkts", sectorName: "Cap mkts" },

    // Power
    { yahooSymbol: "NTPC.NS", symbol: "NTPC", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "POWERGRID.NS", symbol: "POWERGRID", sectorId: "power", sectorName: "Power" },

    // Realty
    { yahooSymbol: "DLF.NS", symbol: "DLF", sectorId: "realty", sectorName: "Realty" },

    // Chem
    { yahooSymbol: "PIDILITIND.NS", symbol: "PIDILITIND", sectorId: "chem", sectorName: "Chem" },

    // FMCG
    { yahooSymbol: "ITC.NS", symbol: "ITC", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "HINDUNILVR.NS", symbol: "HINDUNILVR", sectorId: "fmcg", sectorName: "FMCG" },

    // Insurance
    { yahooSymbol: "SBILIFE.NS", symbol: "SBILIFE", sectorId: "insurance", sectorName: "Insurance" },

    // New-age
    { yahooSymbol: "ETERNAL.NS", symbol: "ETERNAL", sectorId: "new-age", sectorName: "New-age" },
    { yahooSymbol: "PAYTM.NS", symbol: "PAYTM", sectorId: "new-age", sectorName: "New-age" },

    // Others
    { yahooSymbol: "INDIGO.NS", symbol: "INDIGO", sectorId: "others", sectorName: "Others" },

    // Logistics
    { yahooSymbol: "DELHIVERY.NS", symbol: "DELHIVERY", sectorId: "logistics", sectorName: "Logistics" },

    // Metal
    { yahooSymbol: "TATASTEEL.NS", symbol: "TATASTEEL", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "JSWSTEEL.NS", symbol: "JSWSTEEL", sectorId: "metal", sectorName: "Metal" },

    // Telecom
    { yahooSymbol: "BHARTIARTL.NS", symbol: "BHARTIARTL", sectorId: "telecom", sectorName: "Telecom" },

    // Cement
    { yahooSymbol: "ULTRACEMCO.NS", symbol: "ULTRACEMCO", sectorId: "cement", sectorName: "Cement" },

    // IT
    { yahooSymbol: "INFY.NS", symbol: "INFY", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "HCLTECH.NS", symbol: "HCLTECH", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "TCS.NS", symbol: "TCS", sectorId: "it", sectorName: "IT" },

    // Cap goods
    { yahooSymbol: "FINCABLES.NS", symbol: "FINCABLES", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "TDPOWERSYS.NS", symbol: "TDPOWERSYS", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "SIEMENS.NS", symbol: "SIEMENS", sectorId: "cap-goods", sectorName: "Cap goods" },
];

export const NSE_UNIVERSE_BY_YAHOO = new Map<string, NseUniverseEntry>(
    NSE_FLOW_UNIVERSE.map((entry) => [entry.yahooSymbol, entry])
);

/* -------------------------------------------------------------------------- */
/*                    Zero-Dependency Yahoo Protobuf Decoder                  */
/* -------------------------------------------------------------------------- */

function decodeBase64ToBytes(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function readVarintNumber(
    bytes: Uint8Array,
    offset: number
): { value: number; nextOffset: number } {
    let result = 0;
    let multiplier = 1;
    let pos = offset;

    while (pos < bytes.length) {
        const byte = bytes[pos++];
        result += (byte & 0x7f) * multiplier;
        if ((byte & 0x80) === 0) break;
        multiplier *= 128;
    }

    return { value: result, nextOffset: pos };
}

function decodeZigZag(n: number): number {
    return n % 2 === 0 ? n / 2 : -((n + 1) / 2);
}

/**
 * Extracts the base64 protobuf payload from a Yahoo Finance WebSocket frame.
 * `wss://streamer.finance.yahoo.com` normally sends a raw base64 string directly,
 * though some proxies/wrappers send JSON `{ "message": "<base64>" }`.
 */
export function extractYahooWsPayload(rawData: unknown): string | null {
    if (typeof rawData !== "string") return null;
    const trimmed = rawData.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith("{")) {
        try {
            const parsed = JSON.parse(trimmed) as { message?: unknown };
            return typeof parsed.message === "string" ? parsed.message : null;
        } catch {
            return null;
        }
    }

    return trimmed;
}

/**
 * Decodes a base64-encoded `quotefeeder.PricingData` message emitted by
 * `wss://streamer.finance.yahoo.com`.
 */
export function decodeYahooPricingData(
    base64Payload: string
): DecodedYahooPricing | null {
    try {
        const bytes = decodeBase64ToBytes(base64Payload);
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const textDecoder = new TextDecoder();
        const out: DecodedYahooPricing = {};

        let pos = 0;
        while (pos < bytes.length) {
            const tagRes = readVarintNumber(bytes, pos);
            pos = tagRes.nextOffset;

            const fieldNumber = Math.floor(tagRes.value / 8);
            const wireType = tagRes.value % 8;

            if (wireType === 0) {
                // Varint / sint64
                const valRes = readVarintNumber(bytes, pos);
                pos = valRes.nextOffset;
                if (fieldNumber === 3) out.time = decodeZigZag(valRes.value);
                else if (fieldNumber === 9) out.dayVolume = decodeZigZag(valRes.value);
                else if (fieldNumber === 22) out.lastSize = decodeZigZag(valRes.value);
            } else if (wireType === 1) {
                // 64-bit fixed
                pos += 8;
            } else if (wireType === 2) {
                // Length-delimited (string / bytes)
                const lenRes = readVarintNumber(bytes, pos);
                const len = lenRes.value;
                pos = lenRes.nextOffset;
                const slice = bytes.subarray(pos, pos + len);
                pos += len;
                if (fieldNumber === 1) out.id = textDecoder.decode(slice);
            } else if (wireType === 5) {
                // 32-bit float (little-endian)
                if (pos + 4 > bytes.length) break;
                const f = view.getFloat32(pos, true);
                pos += 4;
                if (fieldNumber === 2) out.price = Number(f.toFixed(2));
                else if (fieldNumber === 8) out.changePercent = Number(f.toFixed(2));
                else if (fieldNumber === 12) out.change = Number(f.toFixed(2));
                else if (fieldNumber === 16) out.previousClose = Number(f.toFixed(2));
            } else {
                // Unsupported wire type — stop safely
                break;
            }
        }

        return out.id ? out : null;
    } catch {
        return null;
    }
}

/* -------------------------------------------------------------------------- */
/*                      Quote-to-MoneyFlow Transformation                     */
/* -------------------------------------------------------------------------- */

function clamp(v: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, v));
}

/**
 * Converts live Yahoo Finance NSE quote snapshots into the exact props
 * expected by <MoneyFlowChart />.
 */
export function computeMoneyFlowFromQuotes(
    quotes: Iterable<YahooQuoteSnapshot>
): {
    sectors: SectorFlowItem[];
    stocks: StockFlowItem[];
    totalInflow: number;
    totalOutflow: number;
} {
    const sectorAgg = new Map<
        string,
        {
            id: string;
            name: string;
            inflow: number;
            outflow: number;
            rvolSum: number;
            count: number;
            surge: boolean;
        }
    >();

    // Initialize all 23 sectors so ordering stays clean even if a sector is quiet
    for (const entry of NSE_FLOW_UNIVERSE) {
        if (!sectorAgg.has(entry.sectorId)) {
            sectorAgg.set(entry.sectorId, {
                id: entry.sectorId,
                name: entry.sectorName,
                inflow: 0,
                outflow: 0,
                rvolSum: 0,
                count: 0,
                surge: false,
            });
        }
    }

    const allStocks: StockFlowItem[] = [];
    let totalInflow = 0;
    let totalOutflow = 0;

    for (const q of quotes) {
        if (!q.price || q.price <= 0) continue;

        // Session traded value in ₹ Crores
        const sessionTurnoverCr = (q.price * Math.max(0, q.dayVolume)) / 1e7;
        const rvol = q.dayVolume / Math.max(1, q.avgVolume20d);
        const intensity = clamp(rvol / 2.6, 0.18, 1.0);
        const isSurge = rvol >= 1.75 || Math.abs(q.changePercent) >= 2.25;

        // Estimate directional buy vs sell split from price change + live tick deltas
        const directionalBias = clamp(0.5 + q.changePercent / 5.5, 0.08, 0.92);
        const baseInflowCr = sessionTurnoverCr * directionalBias;
        const baseOutflowCr = sessionTurnoverCr * (1 - directionalBias);

        const stockInflowCr = baseInflowCr + q.liveBuyCr;
        const stockOutflowCr = baseOutflowCr + q.liveSellCr;
        const netCr = stockInflowCr - stockOutflowCr;

        totalInflow += stockInflowCr;
        totalOutflow += stockOutflowCr;

        allStocks.push({
            symbol: q.symbol,
            sectorId: q.sectorId,
            direction: netCr >= 0 ? "inflow" : "outflow",
            value: Math.max(1, Math.round(Math.abs(netCr))),
            surge: isSurge,
            intensity,
        });

        const sec = sectorAgg.get(q.sectorId);
        if (sec) {
            sec.inflow += stockInflowCr;
            sec.outflow += stockOutflowCr;
            sec.rvolSum += rvol;
            sec.count += 1;
            sec.surge = sec.surge || isSurge;
        }
    }

    // Sort sectors from strongest net inflow at top to strongest net outflow at bottom
    const sectors: SectorFlowItem[] = Array.from(sectorAgg.values())
        .map((s) => ({
            id: s.id,
            name: s.name,
            inflow: Math.round(s.inflow),
            outflow: Math.round(s.outflow),
            surge: s.surge,
            intensity:
                s.count > 0 ? clamp(s.rvolSum / s.count / 2.6, 0.18, 1.0) : 0.2,
        }))
        .sort((a, b) => b.inflow - b.outflow - (a.inflow - a.outflow));

    const topInflowStocks = allStocks
        .filter((s) => s.direction === "inflow")
        .sort((a, b) => b.value - a.value)
        .slice(0, 8);

    const topOutflowStocks = allStocks
        .filter((s) => s.direction === "outflow")
        .sort((a, b) => b.value - a.value)
        .slice(0, 8);

    return {
        sectors,
        stocks: [...topInflowStocks, ...topOutflowStocks],
        totalInflow: Math.round(totalInflow),
        totalOutflow: Math.round(totalOutflow),
    };
}