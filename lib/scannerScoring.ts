import type { YahooQuoteSnapshot } from "@/lib/yahooMoneyFlow";

/* -------------------------------------------------------------------------- */
/*                               Domain Types                                 */
/* -------------------------------------------------------------------------- */

export type TradeDirection = "Long" | "Short";

export type OiBuildupType =
    | "Long Buildup"
    | "Short Buildup"
    | "Short Covering"
    | "Long Unwinding";

export type StructureStatus =
    | "Breakout"
    | "Breakdown"
    | "Consolidation"
    | "Rejection";

export type MarketCapTier = "Large Cap" | "Mid Cap" | "Small Cap";

export interface ScannerStockInput {
    symbol: string;
    name: string;
    sectorId: string;
    sectorName: string;
    ltp: number;
    previousClose: number;
    changePercent: number;
    /** Benchmark Nifty 50 intraday % change */
    niftyChangePercent: number;
    /** Intraday volume / 20-day average volume (e.g. 1.8 = 1.8x) */
    volumeExpansion: number;
    dayVolume: number;
    avgVolume20d: number;
    oiBuildup: OiBuildupType;
    /** Optional OI % change (positive in buildup, negative in covering/unwinding) */
    oiChangePercent: number;
    /** True when OI Buildup is inferred from live Price + RVOL ticks */
    oiIsProxy?: boolean;
    structureStatus: StructureStatus;
    /** Average intraday % change of the stock's sector */
    sectorChangePercent: number;
    marketCapCr: number;
    marketCapTier: MarketCapTier;
    isFnO: boolean;
    open?: number;
    high?: number;
    low?: number;
    prevHigh?: number;
    prevLow?: number;
    lastUpdatedMs: number;
}

export interface FactorBreakdown {
    key:
        | "relativeStrength"
        | "volumeExpansion"
        | "oiBuildup"
        | "priceStructure"
        | "sectorStrength";
    label: string;
    /** Weight as percentage (e.g. 25 for 25%) */
    weightPct: number;
    /** Raw sub-score from 0 to 100 before weighting */
    rawScore: number;
    /** Exact weighted points contributed to total (rawScore * weight) */
    weightedPoints: number;
    /** Display value for quick inspection (e.g. "+1.92% vs Nifty") */
    metricDisplay: string;
    /** Concise institutional explanation for "Why this score?" */
    explanation: string;
}

export interface ScoredScannerStock extends ScannerStockInput {
    /** Ranked position (1 = highest confluence score) after filtering/sorting */
    rank: number;
    /** Final Confluence Score from 0 to 100 */
    confluenceScore: number;
    /** Primary directional setup inferred from multi-factor confluence */
    direction: TradeDirection;
    /** Relative Strength excess return vs Nifty (stock % - nifty %) */
    rsVsNiftyPct: number;
    /** Relative Strength ratio (1.00 = inline with Nifty) */
    rsRatio: number;
    /** Factor-by-factor breakdown for the expandable "Why this score?" drawer */
    factors: FactorBreakdown[];
    /** One-line institutional thesis summary */
    thesis: string;
}

export interface ScannerFilters {
    direction: "Both" | TradeDirection;
    minScore: number;
    sector: string; // "ALL" or sectorName
    minVolumeExpansion: number;
    oiBuildup: "ALL" | OiBuildupType;
    marketCap: "ALL" | MarketCapTier;
    fnoOnly: boolean;
    watchlistOnly: boolean;
    searchQuery: string;
}

/* -------------------------------------------------------------------------- */
/*                     Tunable Scoring Weights & Thresholds                   */
/* -------------------------------------------------------------------------- */

/**
 * Institutional Confluence Weights (sum = 1.00 / 100%).
 * Adjust these ratios or individual factor curves below to recalibrate the model.
 */
export const SCANNER_WEIGHTS = {
    relativeStrength: 0.25,
    volumeExpansion: 0.20,
    oiBuildup: 0.20,
    priceStructure: 0.20,
    sectorStrength: 0.15,
} as const;

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
    return Math.round(value * 10) / 10;
}

/* -------------------------------------------------------------------------- */
/*                       Individual Factor Scoring Curves                     */
/* -------------------------------------------------------------------------- */

/**
 * Determines whether the stock is currently setting up as a Long or Short candidate
 * based on price action, RS vs Nifty, OI positioning, and price structure.
 */
function resolveSetupDirection(
    input: ScannerStockInput,
    rsVsNiftyPct: number
): TradeDirection {
    let bullPoints = 0;
    let bearPoints = 0;

    if (input.changePercent >= 0) bullPoints += 2;
    else bearPoints += 2;

    if (rsVsNiftyPct >= 0.15) bullPoints += 2;
    else if (rsVsNiftyPct <= -0.15) bearPoints += 2;

    if (
        input.oiBuildup === "Long Buildup" ||
        input.oiBuildup === "Short Covering"
    ) {
        bullPoints += 2;
    } else {
        bearPoints += 2;
    }

    if (input.structureStatus === "Breakout") bullPoints += 2;
    else if (
        input.structureStatus === "Breakdown" ||
        input.structureStatus === "Rejection"
    ) {
        bearPoints += 2;
    }

    if (input.sectorChangePercent >= 0.2) bullPoints += 1;
    else if (input.sectorChangePercent <= -0.2) bearPoints += 1;

    return bullPoints >= bearPoints ? "Long" : "Short";
}

/**
 * 1. Relative Strength vs Nifty (25% weight)
 * Measures alpha generated over the Nifty 50 benchmark in the trade direction.
 */
function scoreRelativeStrength(
    rsVsNiftyPct: number,
    direction: TradeDirection
): { rawScore: number; explanation: string } {
    // Directional alpha: positive when stock outperforms on Long or underperforms on Short
    const directionalAlpha = direction === "Long" ? rsVsNiftyPct : -rsVsNiftyPct;

    let rawScore: number;
    if (directionalAlpha >= 2.5) rawScore = 98;
    else if (directionalAlpha >= 1.5) rawScore = 84 + ((directionalAlpha - 1.5) / 1.0) * 14;
    else if (directionalAlpha >= 0.6) rawScore = 66 + ((directionalAlpha - 0.6) / 0.9) * 18;
    else if (directionalAlpha >= 0) rawScore = 48 + (directionalAlpha / 0.6) * 18;
    else rawScore = clamp(45 + directionalAlpha * 18, 10, 45);

    const rounded = Math.round(clamp(rawScore, 0, 100));
    const sign = rsVsNiftyPct >= 0 ? "+" : "";
    const verb =
        direction === "Long"
            ? directionalAlpha >= 0.6
                ? "outperforming Nifty 50"
                : "lagging Nifty benchmark"
            : directionalAlpha >= 0.6
              ? "showing sharp relative weakness vs Nifty"
              : "resisting downside vs Nifty";

    return {
        rawScore: rounded,
        explanation: `${sign}${rsVsNiftyPct.toFixed(2)}% spread vs Nifty (${verb}).`,
    };
}

/**
 * 2. Volume Expansion (20% weight)
 * Compares intraday volume against the 20-day session average.
 */
function scoreVolumeExpansion(rvol: number): {
    rawScore: number;
    explanation: string;
} {
    let rawScore: number;
    if (rvol >= 2.6) rawScore = 98;
    else if (rvol >= 2.0) rawScore = 88 + ((rvol - 2.0) / 0.6) * 10;
    else if (rvol >= 1.5) rawScore = 72 + ((rvol - 1.5) / 0.5) * 16;
    else if (rvol >= 1.1) rawScore = 52 + ((rvol - 1.1) / 0.4) * 20;
    else if (rvol >= 0.8) rawScore = 34 + ((rvol - 0.8) / 0.3) * 18;
    else rawScore = clamp((rvol / 0.8) * 34, 10, 34);

    const rounded = Math.round(clamp(rawScore, 0, 100));
    const tier =
        rvol >= 2.0
            ? "Institutional participation surge"
            : rvol >= 1.5
              ? "Healthy above-average volume expansion"
              : rvol >= 1.1
                ? "Moderate volume follow-through"
                : "Sub-par participation vs 20d average";

    return {
        rawScore: rounded,
        explanation: `${rvol.toFixed(2)}x 20-day average volume (${tier}).`,
    };
}

/**
 * 3. Open Interest Buildup (20% weight)
 * Evaluates derivatives positioning alignment with the directional thesis.
 */
function scoreOiBuildup(
    oiBuildup: OiBuildupType,
    oiChangePercent: number,
    direction: TradeDirection,
    oiIsProxy?: boolean
): { rawScore: number; explanation: string } {
    const absOiBonus = clamp(Math.abs(oiChangePercent) * 0.6, 0, 8);
    let base: number;

    if (direction === "Long") {
        switch (oiBuildup) {
            case "Long Buildup":
                base = 90 + absOiBonus;
                break;
            case "Short Covering":
                base = 76 + absOiBonus * 0.6;
                break;
            case "Long Unwinding":
                base = 34;
                break;
            case "Short Buildup":
                base = 16;
                break;
        }
    } else {
        switch (oiBuildup) {
            case "Short Buildup":
                base = 90 + absOiBonus;
                break;
            case "Long Unwinding":
                base = 76 + absOiBonus * 0.6;
                break;
            case "Short Covering":
                base = 34;
                break;
            case "Long Buildup":
                base = 16;
                break;
        }
    }

    const rounded = Math.round(clamp(base, 0, 100));
    const oiDeltaStr = `${oiChangePercent >= 0 ? "+" : ""}${oiChangePercent.toFixed(1)}%`;
    const sourceTag = oiIsProxy ? "price-volume proxy" : "derivatives OI";

    return {
        rawScore: rounded,
        explanation: `${oiBuildup} (${oiDeltaStr} ${sourceTag}) aligned with ${direction.toLowerCase()} bias.`,
    };
}

/**
 * 4. Price Structure Quality (20% weight)
 * Evaluates breakout/breakdown clarity, range location, and rejection wicks.
 */
function scorePriceStructure(
    status: StructureStatus,
    direction: TradeDirection
): { rawScore: number; explanation: string } {
    let rawScore: number;
    let detail: string;

    if (direction === "Long") {
        switch (status) {
            case "Breakout":
                rawScore = 94;
                detail = "Clean expansion above prior swing / session resistance";
                break;
            case "Consolidation":
                rawScore = 68;
                detail = "Tight intraday coil holding upper value area";
                break;
            case "Rejection":
                rawScore = 30;
                detail = "Overhead supply wick dampening long momentum";
                break;
            case "Breakdown":
                rawScore = 15;
                detail = "Trading below key intraday support";
                break;
        }
    } else {
        switch (status) {
            case "Breakdown":
                rawScore = 94;
                detail = "Decisive breach below prior session low / support";
                break;
            case "Rejection":
                rawScore = 86;
                detail = "Sharp supply rejection off intraday highs";
                break;
            case "Consolidation":
                rawScore = 58;
                detail = "Weak compression hovering near lower range";
                break;
            case "Breakout":
                rawScore = 15;
                detail = "Strong upside breakout contradicts short setup";
                break;
        }
    }

    return {
        rawScore,
        explanation: `${status}: ${detail}.`,
    };
}

/**
 * 5. Sector Strength (15% weight)
 * Rewards stocks moving in harmony with strong or weak sector breadth.
 */
function scoreSectorStrength(
    sectorName: string,
    sectorChangePercent: number,
    direction: TradeDirection
): { rawScore: number; explanation: string } {
    const directionalSector =
        direction === "Long" ? sectorChangePercent : -sectorChangePercent;

    let rawScore: number;
    if (directionalSector >= 2.0) rawScore = 96;
    else if (directionalSector >= 1.0) rawScore = 78 + ((directionalSector - 1.0) / 1.0) * 18;
    else if (directionalSector >= 0.3) rawScore = 60 + ((directionalSector - 0.3) / 0.7) * 18;
    else if (directionalSector >= 0) rawScore = 48 + (directionalSector / 0.3) * 12;
    else rawScore = clamp(45 + directionalSector * 18, 12, 45);

    const rounded = Math.round(clamp(rawScore, 0, 100));
    const sign = sectorChangePercent >= 0 ? "+" : "";

    return {
        rawScore: rounded,
        explanation: `${sectorName} index avg ${sign}${sectorChangePercent.toFixed(2)}% (${
            directionalSector >= 0.3 ? "sector tailwind" : "muted sector support"
        }).`,
    };
}

/* -------------------------------------------------------------------------- */
/*                       Main Public Scoring Entry Point                      */
/* -------------------------------------------------------------------------- */

/**
 * Calculates the weighted 0–100 Confluence Score and detailed factor breakdown
 * for a single NSE equity.
 */
export function calculateConfluenceScore(
    input: ScannerStockInput
): ScoredScannerStock {
    const rsVsNiftyPct = input.changePercent - input.niftyChangePercent;
    const rsRatio =
        (100 + input.changePercent) / Math.max(1, 100 + input.niftyChangePercent);
    const direction = resolveSetupDirection(input, rsVsNiftyPct);

    const rs = scoreRelativeStrength(rsVsNiftyPct, direction);
    const vol = scoreVolumeExpansion(input.volumeExpansion);
    const oi = scoreOiBuildup(
        input.oiBuildup,
        input.oiChangePercent,
        direction,
        input.oiIsProxy
    );
    const structure = scorePriceStructure(input.structureStatus, direction);
    const sector = scoreSectorStrength(
        input.sectorName,
        input.sectorChangePercent,
        direction
    );

    const factors: FactorBreakdown[] = [
        {
            key: "relativeStrength",
            label: "Relative Strength",
            weightPct: SCANNER_WEIGHTS.relativeStrength * 100,
            rawScore: rs.rawScore,
            weightedPoints: round1(rs.rawScore * SCANNER_WEIGHTS.relativeStrength),
            metricDisplay: `${rsVsNiftyPct >= 0 ? "+" : ""}${rsVsNiftyPct.toFixed(2)}% vs Nifty`,
            explanation: rs.explanation,
        },
        {
            key: "volumeExpansion",
            label: "Volume Expansion",
            weightPct: SCANNER_WEIGHTS.volumeExpansion * 100,
            rawScore: vol.rawScore,
            weightedPoints: round1(vol.rawScore * SCANNER_WEIGHTS.volumeExpansion),
            metricDisplay: `${input.volumeExpansion.toFixed(2)}x RVOL`,
            explanation: vol.explanation,
        },
        {
            key: "oiBuildup",
            label: "OI Buildup",
            weightPct: SCANNER_WEIGHTS.oiBuildup * 100,
            rawScore: oi.rawScore,
            weightedPoints: round1(oi.rawScore * SCANNER_WEIGHTS.oiBuildup),
            metricDisplay: input.oiBuildup,
            explanation: oi.explanation,
        },
        {
            key: "priceStructure",
            label: "Price Structure",
            weightPct: SCANNER_WEIGHTS.priceStructure * 100,
            rawScore: structure.rawScore,
            weightedPoints: round1(
                structure.rawScore * SCANNER_WEIGHTS.priceStructure
            ),
            metricDisplay: input.structureStatus,
            explanation: structure.explanation,
        },
        {
            key: "sectorStrength",
            label: "Sector Strength",
            weightPct: SCANNER_WEIGHTS.sectorStrength * 100,
            rawScore: sector.rawScore,
            weightedPoints: round1(sector.rawScore * SCANNER_WEIGHTS.sectorStrength),
            metricDisplay: `${input.sectorChangePercent >= 0 ? "+" : ""}${input.sectorChangePercent.toFixed(2)}%`,
            explanation: sector.explanation,
        },
    ];

    const rawTotal = factors.reduce((sum, f) => sum + f.weightedPoints, 0);
    const confluenceScore = Math.round(clamp(rawTotal, 0, 100));

    const topDrivers = [...factors]
        .sort((a, b) => b.weightedPoints - a.weightedPoints)
        .slice(0, 2)
        .map((f) => f.label);

    const thesis = `${direction} ${input.structureStatus.toLowerCase()} driven by ${topDrivers.join(
        " & "
    )} (${input.oiBuildup}).`;

    return {
        ...input,
        rank: 0,
        confluenceScore,
        direction,
        rsVsNiftyPct,
        rsRatio,
        factors,
        thesis,
    };
}

/* -------------------------------------------------------------------------- */
/*                    Live Yahoo Snapshot → Scanner Adapter                   */
/* -------------------------------------------------------------------------- */

function deriveLiquidityTier(avgTurnoverCr: number): MarketCapTier {
    if (avgTurnoverCr >= 300) return "Large Cap";
    if (avgTurnoverCr >= 80) return "Mid Cap";
    return "Small Cap";
}

/**
 * Classifies intraday price structure from live quote + session OHLC & prior-day range.
 */
export function classifyLivePriceStructure(q: YahooQuoteSnapshot): StructureStatus {
    const high = q.high ?? Math.max(q.price, q.previousClose);
    const low = q.low ?? Math.min(q.price, q.previousClose);
    const span = Math.max(0.01, high - low);
    const rangePos = (q.price - low) / span; // 1 = at high, 0 = at low
    const dayRangePct = q.previousClose > 0 ? (span / q.previousClose) * 100 : 0;

    // Bearish supply rejection: pushed meaningfully higher intraday but closed/trading near lows
    if (
        dayRangePct >= 1.1 &&
        rangePos <= 0.36 &&
        q.changePercent <= 0.35 &&
        (q.prevHigh ? high >= q.prevHigh * 0.996 : true)
    ) {
        return "Rejection";
    }

    // Bullish breakout: positive expansion above prior high or holding upper 28% of range
    if (
        q.changePercent >= 1.0 &&
        ((q.prevHigh !== undefined && q.price >= q.prevHigh) || rangePos >= 0.7)
    ) {
        return "Breakout";
    }

    // Bearish breakdown: negative expansion below prior low or pinned in lower 30% of range
    if (
        q.changePercent <= -1.0 &&
        ((q.prevLow !== undefined && q.price <= q.prevLow) || rangePos <= 0.3)
    ) {
        return "Breakdown";
    }

    // Secondary momentum breakout/breakdown even without prevHigh/prevLow
    if (q.changePercent >= 1.65 && rangePos >= 0.58) return "Breakout";
    if (q.changePercent <= -1.65 && rangePos <= 0.42) return "Breakdown";

    return "Consolidation";
}

/**
 * Derives an intraday OI Buildup classification from live Price % + RVOL + tick flow.
 * Note: Yahoo Finance's free stream does not expose NSE derivatives OI directly,
 * so this acts as an accurate Price-Volume positioning proxy when running live.
 */
export function deriveLiveOiBuildup(
    q: YahooQuoteSnapshot,
    rvol: number
): { oiBuildup: OiBuildupType; oiChangePercent: number } {
    const netTickBias = q.liveBuyCr - q.liveSellCr;
    const effectiveUp =
        Math.abs(q.changePercent) >= 0.15 ? q.changePercent >= 0 : netTickBias >= 0;

    if (effectiveUp) {
        if (rvol >= 1.15 || q.changePercent >= 1.2) {
            return {
                oiBuildup: "Long Buildup",
                oiChangePercent: round1(clamp(rvol * 4.8 + q.changePercent * 1.4, 2.2, 18.5)),
            };
        }
        return {
            oiBuildup: "Short Covering",
            oiChangePercent: round1(-clamp((2.0 - rvol) * 3.2 + q.changePercent, 1.4, 11.0)),
        };
    }

    if (rvol >= 1.15 || q.changePercent <= -1.2) {
        return {
            oiBuildup: "Short Buildup",
            oiChangePercent: round1(
                clamp(rvol * 4.6 + Math.abs(q.changePercent) * 1.4, 2.0, 17.5)
            ),
        };
    }

    return {
        oiBuildup: "Long Unwinding",
        oiChangePercent: round1(
            -clamp((2.0 - rvol) * 2.8 + Math.abs(q.changePercent), 1.2, 9.8)
        ),
    };
}

/**
 * Converts live Yahoo Finance quotes + Nifty 50 % change into scored scanner inputs,
 * automatically computing live Sector Strength averages across each NSE sector.
 */
export function buildLiveScannerInputs(
    quotes: YahooQuoteSnapshot[],
    niftyChangePercent: number
): ScannerStockInput[] {
    // 1. Aggregate live sector performance
    const sectorStats = new Map<string, { sumPct: number; count: number }>();
    for (const q of quotes) {
        const cur = sectorStats.get(q.sectorId);
        if (cur) {
            cur.sumPct += q.changePercent;
            cur.count += 1;
        } else {
            sectorStats.set(q.sectorId, { sumPct: q.changePercent, count: 1 });
        }
    }

    // 2. Map each live quote into a ScannerStockInput
    return quotes
        .filter((q) => q.price > 0)
        .map((q) => {
            const avgTurnoverCr = Math.max(
                1,
                Math.round((q.price * Math.max(1, q.avgVolume20d)) / 1e7)
            );
            const rvol = clamp(q.dayVolume / Math.max(1, q.avgVolume20d), 0.25, 6.0);
            const sectorStat = sectorStats.get(q.sectorId);
            const sectorChangePercent = sectorStat
                ? sectorStat.sumPct / Math.max(1, sectorStat.count)
                : q.changePercent;

            const structureStatus = classifyLivePriceStructure(q);
            const { oiBuildup, oiChangePercent } = deriveLiveOiBuildup(q, rvol);

            return {
                symbol: q.symbol,
                name: q.name ?? q.symbol,
                sectorId: q.sectorId,
                sectorName: q.sectorName,
                ltp: q.price,
                previousClose: q.previousClose,
                changePercent: q.changePercent,
                niftyChangePercent,
                volumeExpansion: rvol,
                dayVolume: q.dayVolume,
                avgVolume20d: q.avgVolume20d,
                oiBuildup,
                oiChangePercent,
                oiIsProxy: true,
                structureStatus,
                sectorChangePercent,
                marketCapCr: avgTurnoverCr,
                marketCapTier: deriveLiquidityTier(avgTurnoverCr),
                isFnO: q.isFnO ?? true,
                open: q.open,
                high: q.high,
                low: q.low,
                prevHigh: q.prevHigh,
                prevLow: q.prevLow,
                lastUpdatedMs: q.lastUpdatedMs,
            };
        });
}
