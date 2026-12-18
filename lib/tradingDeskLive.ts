import type { LiveIntradayBar } from "@/app/api/yahoo-intraday/route";
import {
    classifyLivePriceStructure,
    deriveLiveOiBuildup,
    type OiBuildupType,
    type StructureStatus,
} from "@/lib/scannerScoring";
import type { YahooQuoteSnapshot } from "@/lib/yahooMoneyFlow";

/* -------------------------------------------------------------------------- */
/*                     Shared TradeFinder R-Factor Helper                     */
/* -------------------------------------------------------------------------- */

/**
 * Computes TradeFinder-style R-Factor (Relative Momentum & Participation Factor):
 * combines RVOL, intraday % velocity, and intraday range expansion vs prior close.
 */
export function computeRFactor(q: YahooQuoteSnapshot, rvol: number): number {
    const high = q.high ?? q.price;
    const low = q.low ?? q.price;
    const rangePct =
        q.previousClose > 0 ? ((high - low) / q.previousClose) * 100 : 0;
    const raw =
        0.35 +
        rvol * 0.62 +
        Math.abs(q.changePercent) * 0.36 +
        Math.min(1.2, rangePct * 0.14);
    return Number(Math.min(4.95, Math.max(0.25, raw)).toFixed(2));
}

/* -------------------------------------------------------------------------- */
/*                      0. Live Index Mover (Nifty Points)                    */
/* -------------------------------------------------------------------------- */

const NIFTY_HEAVYWEIGHT_WEIGHTS: Record<string, number> = {
    HDFCBANK: 11.8,
    RELIANCE: 9.2,
    ICICIBANK: 8.1,
    INFY: 5.9,
    BHARTIARTL: 4.1,
    TCS: 3.9,
    LT: 3.8,
    ITC: 3.7,
    SBIN: 3.2,
    AXISBANK: 3.0,
    KOTAKBANK: 2.5,
    BAJFINANCE: 2.1,
    HINDUNILVR: 2.1,
    "M&M": 2.1,
    SUNPHARMA: 1.8,
    MARUTI: 1.5,
    NTPC: 1.5,
    TMPV: 1.4,
    TITAN: 1.4,
    HCLTECH: 1.4,
};

export interface IndexMoverItem {
    symbol: string;
    name: string;
    ltp: number;
    changePercent: number;
    indexWeightPct: number;
    niftyPointsContrib: number;
    rFactor: number;
}

export function computeLiveIndexMovers(
    quotes: YahooQuoteSnapshot[],
    niftySpot = 24500
): { positive: IndexMoverItem[]; negative: IndexMoverItem[]; netPoints: number } {
    const movers: IndexMoverItem[] = [];
    let netPoints = 0;

    for (const q of quotes) {
        const weight = NIFTY_HEAVYWEIGHT_WEIGHTS[q.symbol];
        if (!weight || q.price <= 0) continue;
        const rvol = Math.min(5, Math.max(0.3, q.dayVolume / Math.max(1, q.avgVolume20d)));
        const pts = (niftySpot * (weight / 100) * q.changePercent) / 100;
        netPoints += pts;
        movers.push({
            symbol: q.symbol,
            name: q.name ?? q.symbol,
            ltp: q.price,
            changePercent: q.changePercent,
            indexWeightPct: weight,
            niftyPointsContrib: Number(pts.toFixed(2)),
            rFactor: computeRFactor(q, rvol),
        });
    }

    const positive = movers
        .filter((m) => m.niftyPointsContrib >= 0)
        .sort((a, b) => b.niftyPointsContrib - a.niftyPointsContrib)
        .slice(0, 6);

    const negative = movers
        .filter((m) => m.niftyPointsContrib < 0)
        .sort((a, b) => a.niftyPointsContrib - b.niftyPointsContrib)
        .slice(0, 6);

    return {
        positive,
        negative,
        netPoints: Number(netPoints.toFixed(2)),
    };
}

/* -------------------------------------------------------------------------- */
/*                      1. Live Option Clock Types & Builder                  */
/* -------------------------------------------------------------------------- */

export type OptionIndexSymbol = "NIFTY" | "BANKNIFTY" | "FINNIFTY";

export interface OptionStrikeActivity {
    strike: number;
    callFlowScore: number;
    putFlowScore: number;
    callAction:
        | "Call Buying"
        | "Call Writing"
        | "Call Short Covering"
        | "Call Unwinding";
    putAction:
        | "Put Buying"
        | "Put Writing"
        | "Put Short Covering"
        | "Put Unwinding";
    netSpotTiltPct: number;
}

export interface OptionClockSlot {
    id: string;
    windowLabel: string;
    sessionPhase: string;
    startAngleDeg: number;
    endAngleDeg: number;
    startMinIst: number;
    endMinIst: number;
    spotMovePct: number;
    barCount: number;
    closePrice: number;
    volumeTotal: number;
    bullishVolPct: number;
    bearishVolPct: number;
    dominantBias: "Bullish" | "Bearish" | "Neutral / Range";
    headlineMove: string;
    playerSummary: string;
    strikes: OptionStrikeActivity[];
}

const CLOCK_WINDOWS: Array<{
    id: string;
    windowLabel: string;
    sessionPhase: string;
    startAngleDeg: number;
    endAngleDeg: number;
    startMinIst: number;
    endMinIst: number;
}> = [
    { id: "09:15-09:45", windowLabel: "09:15 – 09:45", sessionPhase: "Opening Bell", startAngleDeg: -90, endAngleDeg: -30, startMinIst: 9 * 60 + 15, endMinIst: 9 * 60 + 45 },
    { id: "09:45-10:30", windowLabel: "09:45 – 10:30", sessionPhase: "Initial Balance", startAngleDeg: -30, endAngleDeg: 30, startMinIst: 9 * 60 + 45, endMinIst: 10 * 60 + 30 },
    { id: "10:30-11:30", windowLabel: "10:30 – 11:30", sessionPhase: "Mid-Morning Trend", startAngleDeg: 30, endAngleDeg: 90, startMinIst: 10 * 60 + 30, endMinIst: 11 * 60 + 30 },
    { id: "11:30-13:00", windowLabel: "11:30 – 13:00", sessionPhase: "Midday Digestion", startAngleDeg: 90, endAngleDeg: 150, startMinIst: 11 * 60 + 30, endMinIst: 13 * 60 },
    { id: "13:00-14:15", windowLabel: "13:00 – 14:15", sessionPhase: "European Overlap", startAngleDeg: 150, endAngleDeg: 210, startMinIst: 13 * 60, endMinIst: 14 * 60 + 15 },
    { id: "14:15-15:30", windowLabel: "14:15 – 15:30", sessionPhase: "Closing Flow", startAngleDeg: 210, endAngleDeg: 270, startMinIst: 14 * 60 + 15, endMinIst: 15 * 60 + 35 },
];

export function buildLiveOptionClockFromBars(
    index: OptionIndexSymbol,
    bars: LiveIntradayBar[],
    fallbackSpot: number
): OptionClockSlot[] {
    const step = index === "BANKNIFTY" ? 100 : 50;

    return CLOCK_WINDOWS.map((win) => {
        const slice = bars.filter(
            (b) => b.minutesIst >= win.startMinIst && b.minutesIst < win.endMinIst
        );

        const open = slice[0]?.open ?? fallbackSpot;
        const close = slice[slice.length - 1]?.close ?? fallbackSpot;
        const spotMovePct = open > 0 ? ((close - open) / open) * 100 : 0;

        let upBars = 0;
        let downBars = 0;
        let volSum = 0;
        for (const b of slice) {
            volSum += b.volume;
            if (b.close >= b.open) upBars += 1;
            else downBars += 1;
        }

        const totalDir = Math.max(1, upBars + downBars);
        const bullishVolPct =
            slice.length > 0
                ? Math.round(
                      Math.min(92, Math.max(8, (upBars / totalDir) * 65 + (spotMovePct >= 0 ? 22 : 8)))
                  )
                : 50;
        const bearishVolPct = 100 - bullishVolPct;

        const dominantBias: OptionClockSlot["dominantBias"] =
            spotMovePct >= 0.12
                ? "Bullish"
                : spotMovePct <= -0.12
                  ? "Bearish"
                  : "Neutral / Range";

        const atmStrike = Math.round(close / step) * step;
        const strikeOffsets = [-step * 2, -step, 0, step, step * 2];

        const strikes: OptionStrikeActivity[] = strikeOffsets.map((offset, sIdx) => {
            const strike = atmStrike + offset;
            const isBelowSpot = offset <= 0;
            const isBull = dominantBias === "Bullish";
            const isBear = dominantBias === "Bearish";

            const callAction: OptionStrikeActivity["callAction"] = isBull
                ? isBelowSpot
                    ? "Call Short Covering"
                    : "Call Buying"
                : "Call Writing";

            const putAction: OptionStrikeActivity["putAction"] = isBull
                ? "Put Writing"
                : isBear
                  ? isBelowSpot
                      ? "Put Unwinding"
                      : "Put Buying"
                  : "Put Writing";

            const distanceWeight = 1 - Math.abs(sIdx - 2) * 0.14;
            const callFlowScore = Math.round(
                Math.min(96, Math.max(18, (42 + Math.abs(spotMovePct) * 85) * distanceWeight))
            );
            const putFlowScore = Math.round(
                Math.min(
                    96,
                    Math.max(18, (46 + Math.abs(spotMovePct) * 80 + (isBelowSpot ? 14 : -8)) * distanceWeight)
                )
            );

            return {
                strike,
                callFlowScore,
                putFlowScore,
                callAction,
                putAction,
                netSpotTiltPct: Number((spotMovePct * (isBelowSpot ? 1.1 : 0.85)).toFixed(2)),
            };
        });

        const headlineMove =
            slice.length === 0
                ? `${win.sessionPhase}: Session window not traded yet`
                : dominantBias === "Bullish"
                  ? `Spot +${spotMovePct.toFixed(2)}% · Put Writing & ${atmStrike} CE Demand`
                  : dominantBias === "Bearish"
                    ? `Spot ${spotMovePct.toFixed(2)}% · ${atmStrike} CE Supply & Put Defence`
                    : `Spot ${spotMovePct >= 0 ? "+" : ""}${spotMovePct.toFixed(2)}% · Range Equilibrium Near ${atmStrike}`;

        const playerSummary =
            slice.length === 0
                ? `Intraday bars for ${win.windowLabel} IST will populate automatically once this market window opens.`
                : `Derived from ${slice.length} live ${index} intraday bars (${open.toLocaleString(
                      "en-IN"
                  )} → ${close.toLocaleString("en-IN")}). ${
                      dominantBias === "Bullish"
                          ? `Upward expansion favored Put support building below ${atmStrike} and Call momentum.`
                          : dominantBias === "Bearish"
                            ? `Downward pressure favored overhead Call writing near ${atmStrike} and Put demand.`
                            : `Balanced two-way candles kept price anchored near ${atmStrike}.`
                  }`;

        return {
            ...win,
            spotMovePct,
            barCount: slice.length,
            closePrice: close,
            volumeTotal: volSum,
            bullishVolPct,
            bearishVolPct,
            dominantBias,
            headlineMove,
            playerSummary,
            strikes,
        };
    });
}

/* -------------------------------------------------------------------------- */
/*                      2. Live Option Apex Types & Builder                   */
/* -------------------------------------------------------------------------- */

export interface OptionApexCandle {
    id: string;
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    priceDeltaPct: number;
    volume: number;
    buildupType: OiBuildupType;
    sentimentScore: number;
    note: string;
}

export function buildLiveOptionApexFromBars(
    bars: LiveIntradayBar[]
): OptionApexCandle[] {
    if (bars.length === 0) return [];
    const avgRange =
        bars.reduce((sum, b) => sum + Math.max(0.01, b.high - b.low), 0) /
        bars.length;

    return bars.map((b, idx) => {
        const delta = b.close - b.open;
        const priceDeltaPct = b.open > 0 ? (delta / b.open) * 100 : 0;
        const candleRange = Math.max(0.01, b.high - b.low);
        const rangeExpansion = candleRange / Math.max(0.01, avgRange);
        const closePos = (b.close - b.low) / candleRange;

        let buildupType: OiBuildupType;
        if (delta >= 0) {
            buildupType =
                rangeExpansion >= 0.95 && closePos >= 0.55
                    ? "Long Buildup"
                    : "Short Covering";
        } else {
            buildupType =
                rangeExpansion >= 0.95 && closePos <= 0.45
                    ? "Short Buildup"
                    : "Long Unwinding";
        }

        const rawSent = Math.round(
            Math.max(-95, Math.min(95, priceDeltaPct * 260 + (closePos - 0.5) * 40))
        );

        return {
            id: `bar_${idx}_${b.timestampMs}`,
            time: b.timeIst,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
            priceDeltaPct,
            volume: b.volume,
            buildupType,
            sentimentScore: rawSent,
            note: `${buildupType} bar (${rangeExpansion.toFixed(
                2
            )}x avg range, close at ${Math.round(closePos * 100)}% of candle).`,
        };
    });
}

/* -------------------------------------------------------------------------- */
/*                            3. Live Market Pulse                            */
/* -------------------------------------------------------------------------- */

export interface MarketPulseItem {
    symbol: string;
    name: string;
    sectorName: string;
    ltp: number;
    changePercent: number;
    rvol: number;
    rFactor: number;
    netFlowCr: number;
    positionStrength: number;
    bias: "Bullish" | "Bearish";
    activityTag:
        | "Intraday Boost"
        | "High Powered Stock"
        | "Aggressive Shorting"
        | "Long Liquidation"
        | "Short Squeeze Impulse";
    oiBuildup: OiBuildupType;
}

export function buildLiveMarketPulse(quotes: YahooQuoteSnapshot[]): MarketPulseItem[] {
    return quotes
        .filter((q) => q.price > 0)
        .map((q) => {
            const rvol = Math.min(5, Math.max(0.3, q.dayVolume / Math.max(1, q.avgVolume20d)));
            const rFactor = computeRFactor(q, rvol);
            const turnoverCr = (q.price * q.dayVolume) / 1e7;
            const bias: "Bullish" | "Bearish" = q.changePercent >= 0 ? "Bullish" : "Bearish";
            const directionalBias = Math.min(0.92, Math.max(0.08, 0.5 + q.changePercent / 5.5));
            const netFlowCr = Math.round(
                turnoverCr * (directionalBias - (1 - directionalBias)) +
                    (q.liveBuyCr - q.liveSellCr)
            );
            const { oiBuildup } = deriveLiveOiBuildup(q, rvol);

            const strengthRaw =
                Math.min(45, Math.abs(q.changePercent) * 14) +
                Math.min(35, rvol * 16) +
                Math.min(20, Math.log10(Math.max(10, Math.abs(netFlowCr) + 10)) * 7);
            const positionStrength = Math.min(99, Math.max(25, Math.round(strengthRaw)));

            let activityTag: MarketPulseItem["activityTag"];
            if (bias === "Bullish") {
                if (rvol >= 1.9 || rFactor >= 2.3) activityTag = "High Powered Stock";
                else if (oiBuildup === "Short Covering") activityTag = "Short Squeeze Impulse";
                else activityTag = "Intraday Boost";
            } else {
                activityTag =
                    oiBuildup === "Short Buildup"
                        ? "Aggressive Shorting"
                        : "Long Liquidation";
            }

            return {
                symbol: q.symbol,
                name: q.name ?? q.symbol,
                sectorName: q.sectorName,
                ltp: q.price,
                changePercent: q.changePercent,
                rvol,
                rFactor,
                netFlowCr,
                positionStrength,
                bias,
                activityTag,
                oiBuildup,
            };
        })
        .sort((a, b) => b.rFactor - a.rFactor || b.positionStrength - a.positionStrength);
}

/* -------------------------------------------------------------------------- */
/*                           4. Live Insider Strategy                         */
/* -------------------------------------------------------------------------- */

export type InsiderStructureLabel =
    | "Breakout"
    | "Accumulation"
    | "Breakdown"
    | "Distribution"
    | "Spring Reversal";

export interface InsiderSetupItem {
    symbol: string;
    name: string;
    sectorName: string;
    ltp: number;
    priceChangePct: number;
    volumeGrowthPct: number;
    oiGrowthPct: number;
    rFactor: number;
    structureLabel: InsiderStructureLabel;
    direction: "Long" | "Short";
    confluenceScore: number;
    triggerLevel: number;
    invalidationLevel: number;
    targetLevel: number;
    rewardRisk: string;
    rationale: string;
}

export function buildLiveInsiderSetups(quotes: YahooQuoteSnapshot[]): InsiderSetupItem[] {
    return quotes
        .filter((q) => q.price > 0)
        .map((q) => {
            const rvol = Math.min(5, Math.max(0.3, q.dayVolume / Math.max(1, q.avgVolume20d)));
            const rFactor = computeRFactor(q, rvol);
            const volumeGrowthPct = Math.round((rvol - 1) * 100);
            const { oiChangePercent } = deriveLiveOiBuildup(q, rvol);
            const baseStruct: StructureStatus = classifyLivePriceStructure(q);
            const direction: "Long" | "Short" = q.changePercent >= 0 ? "Long" : "Short";

            let structureLabel: InsiderStructureLabel;
            if (baseStruct === "Breakout") structureLabel = "Breakout";
            else if (baseStruct === "Breakdown") structureLabel = "Breakdown";
            else if (baseStruct === "Rejection") {
                structureLabel = direction === "Long" ? "Spring Reversal" : "Distribution";
            } else {
                structureLabel = direction === "Long" ? "Accumulation" : "Distribution";
            }

            const score = Math.min(
                98,
                Math.max(
                    35,
                    Math.round(
                        Math.min(38, Math.abs(q.changePercent) * 12) +
                            Math.min(34, rvol * 15) +
                            Math.min(28, Math.abs(oiChangePercent) * 1.9)
                    )
                )
            );

            const triggerLevel = Number(
                (direction === "Long"
                    ? q.prevHigh ?? q.high ?? q.price * 0.99
                    : q.prevLow ?? q.low ?? q.price * 1.01
                ).toFixed(2)
            );
            const invalidationLevel = Number(
                (direction === "Long"
                    ? q.low ?? q.previousClose
                    : q.high ?? q.previousClose
                ).toFixed(2)
            );
            const risk = Math.max(q.price * 0.008, Math.abs(q.price - invalidationLevel));
            const targetLevel = Number(
                (direction === "Long" ? q.price + risk * 2.2 : q.price - risk * 2.2).toFixed(2)
            );

            return {
                symbol: q.symbol,
                name: q.name ?? q.symbol,
                sectorName: q.sectorName,
                ltp: q.price,
                priceChangePct: q.changePercent,
                volumeGrowthPct,
                oiGrowthPct: Number(Math.abs(oiChangePercent).toFixed(1)),
                rFactor,
                structureLabel,
                direction,
                confluenceScore: score,
                triggerLevel,
                invalidationLevel,
                targetLevel,
                rewardRisk: score >= 85 ? "2.8 : 1" : score >= 75 ? "2.3 : 1" : "1.8 : 1",
                rationale: `${structureLabel} setup with ${
                    volumeGrowthPct >= 0 ? "+" : ""
                }${volumeGrowthPct}% volume vs 20d avg and R-Factor ${rFactor.toFixed(2)}.`,
            };
        })
        .sort((a, b) => b.confluenceScore - a.confluenceScore);
}

/* -------------------------------------------------------------------------- */
/*                             5. Live Sector Scope                           */
/* -------------------------------------------------------------------------- */

export interface SectorScopeStock {
    symbol: string;
    name: string;
    ltp: number;
    changePercent: number;
    rvol: number;
    rFactor: number;
    oiBuildup: OiBuildupType;
    playerStrength: number;
}

export interface SectorScopeItem {
    sectorId: string;
    sectorName: string;
    avgChangePct: number;
    avgRvol: number;
    avgRFactor: number;
    netFlowCr: number;
    momentumScore: number;
    advancers: number;
    decliners: number;
    bias: "Bullish" | "Bearish";
    stocks: SectorScopeStock[];
}

export function buildLiveSectorScope(quotes: YahooQuoteSnapshot[]): SectorScopeItem[] {
    const map = new Map<
        string,
        {
            sectorId: string;
            sectorName: string;
            pctSum: number;
            rvolSum: number;
            rFactorSum: number;
            netFlowCr: number;
            advancers: number;
            decliners: number;
            stocks: SectorScopeStock[];
        }
    >();

    for (const q of quotes) {
        if (q.price <= 0) continue;
        const rvol = Math.min(5, Math.max(0.3, q.dayVolume / Math.max(1, q.avgVolume20d)));
        const rFactor = computeRFactor(q, rvol);
        const turnoverCr = (q.price * q.dayVolume) / 1e7;
        const directionalBias = Math.min(0.92, Math.max(0.08, 0.5 + q.changePercent / 5.5));
        const netCr =
            turnoverCr * (directionalBias - (1 - directionalBias)) +
            (q.liveBuyCr - q.liveSellCr);
        const { oiBuildup } = deriveLiveOiBuildup(q, rvol);
        const playerStrength = Math.min(
            99,
            Math.max(25, Math.round(Math.abs(q.changePercent) * 15 + rvol * 20))
        );

        const stockRow: SectorScopeStock = {
            symbol: q.symbol,
            name: q.name ?? q.symbol,
            ltp: q.price,
            changePercent: q.changePercent,
            rvol,
            rFactor,
            oiBuildup,
            playerStrength,
        };

        const cur = map.get(q.sectorId);
        if (cur) {
            cur.pctSum += q.changePercent;
            cur.rvolSum += rvol;
            cur.rFactorSum += rFactor;
            cur.netFlowCr += netCr;
            if (q.changePercent >= 0) cur.advancers += 1;
            else cur.decliners += 1;
            cur.stocks.push(stockRow);
        } else {
            map.set(q.sectorId, {
                sectorId: q.sectorId,
                sectorName: q.sectorName,
                pctSum: q.changePercent,
                rvolSum: rvol,
                rFactorSum: rFactor,
                netFlowCr: netCr,
                advancers: q.changePercent >= 0 ? 1 : 0,
                decliners: q.changePercent < 0 ? 1 : 0,
                stocks: [stockRow],
            });
        }
    }

    return Array.from(map.values())
        .map((s) => {
            const count = Math.max(1, s.stocks.length);
            const avgChangePct = s.pctSum / count;
            const avgRvol = s.rvolSum / count;
            const avgRFactor = Number((s.rFactorSum / count).toFixed(2));
            const momentumScore = Math.min(
                98,
                Math.max(20, Math.round(Math.abs(avgChangePct) * 20 + avgRvol * 22))
            );
            return {
                sectorId: s.sectorId,
                sectorName: s.sectorName,
                avgChangePct,
                avgRvol,
                avgRFactor,
                netFlowCr: Math.round(s.netFlowCr),
                momentumScore,
                advancers: s.advancers,
                decliners: s.decliners,
                bias: avgChangePct >= 0 ? ("Bullish" as const) : ("Bearish" as const),
                stocks: s.stocks.sort((a, b) => b.rFactor - a.rFactor),
            };
        })
        .sort((a, b) => b.avgRFactor - a.avgRFactor);
}

/* -------------------------------------------------------------------------- */
/*                            6. Live Swing Spectrum                          */
/* -------------------------------------------------------------------------- */

export type SwingBarrierType =
    | "20D High Breakout"
    | "Multi-Week Range Breakout"
    | "20D Low Breakdown"
    | "SMA20 Trend Reclaim"
    | "Resistance Test";

export interface SwingSpectrumItem {
    symbol: string;
    name: string;
    sectorName: string;
    ltp: number;
    changePercent: number;
    barrierType: SwingBarrierType;
    barrierLevel: number;
    breakoutDistancePct: number;
    sma20: number;
    rvol: number;
    rFactor: number;
    trendStrength: number;
    direction: "Bullish" | "Bearish";
    swingTarget: number;
    stopLoss: number;
    horizonDays: string;
}

export function buildLiveSwingSetups(quotes: YahooQuoteSnapshot[]): SwingSpectrumItem[] {
    return quotes
        .filter((q) => q.price > 0)
        .map((q) => {
            const rvol = Math.min(5, Math.max(0.3, q.dayVolume / Math.max(1, q.avgVolume20d)));
            const rFactor = computeRFactor(q, rvol);
            const high20d = q.high20d ?? q.prevHigh ?? q.high ?? q.price * 1.01;
            const low20d = q.low20d ?? q.prevLow ?? q.low ?? q.price * 0.99;
            const sma20 = q.sma20 ?? q.previousClose;

            const distAboveHigh = ((q.price - high20d) / Math.max(1, high20d)) * 100;
            const distBelowLow = ((q.price - low20d) / Math.max(1, low20d)) * 100;
            const aboveSma20 = q.price >= sma20;

            let barrierType: SwingBarrierType;
            let barrierLevel: number;
            let breakoutDistancePct: number;
            let direction: "Bullish" | "Bearish";

            if (q.price >= high20d * 0.998) {
                barrierType = "20D High Breakout";
                barrierLevel = Number(high20d.toFixed(2));
                breakoutDistancePct = Number(distAboveHigh.toFixed(2));
                direction = "Bullish";
            } else if (q.price <= low20d * 1.002) {
                barrierType = "20D Low Breakdown";
                barrierLevel = Number(low20d.toFixed(2));
                breakoutDistancePct = Number(distBelowLow.toFixed(2));
                direction = "Bearish";
            } else if (aboveSma20 && q.changePercent >= 0.75) {
                barrierType =
                    q.price >= high20d * 0.985
                        ? "Multi-Week Range Breakout"
                        : "SMA20 Trend Reclaim";
                barrierLevel = Number(
                    (barrierType === "Multi-Week Range Breakout" ? high20d : sma20).toFixed(2)
                );
                breakoutDistancePct = Number(
                    (((q.price - barrierLevel) / Math.max(1, barrierLevel)) * 100).toFixed(2)
                );
                direction = "Bullish";
            } else if (!aboveSma20 && q.changePercent <= -0.75) {
                barrierType = "20D Low Breakdown";
                barrierLevel = Number(low20d.toFixed(2));
                breakoutDistancePct = Number(distBelowLow.toFixed(2));
                direction = "Bearish";
            } else {
                barrierType = "Resistance Test";
                barrierLevel = Number(high20d.toFixed(2));
                breakoutDistancePct = Number(distAboveHigh.toFixed(2));
                direction = q.changePercent >= 0 ? "Bullish" : "Bearish";
            }

            const trendBonus =
                barrierType === "20D High Breakout" || barrierType === "20D Low Breakdown"
                    ? 24
                    : barrierType === "Multi-Week Range Breakout"
                      ? 18
                      : 10;

            const trendStrength = Math.min(
                98,
                Math.max(
                    30,
                    Math.round(
                        trendBonus +
                            Math.min(34, Math.abs(q.changePercent) * 12) +
                            Math.min(30, rvol * 14) +
                            (aboveSma20 === (direction === "Bullish") ? 10 : 0)
                    )
                )
            );

            const swingTarget = Number(
                (direction === "Bullish" ? q.price * 1.055 : q.price * 0.945).toFixed(2)
            );
            const stopLoss = Number(
                (direction === "Bullish" ? q.price * 0.975 : q.price * 1.025).toFixed(2)
            );

            return {
                symbol: q.symbol,
                name: q.name ?? q.symbol,
                sectorName: q.sectorName,
                ltp: q.price,
                changePercent: q.changePercent,
                barrierType,
                barrierLevel,
                breakoutDistancePct,
                sma20: Number(sma20.toFixed(2)),
                rvol,
                rFactor,
                trendStrength,
                direction,
                swingTarget,
                stopLoss,
                horizonDays: "5–15D",
            };
        })
        .sort((a, b) => b.trendStrength - a.trendStrength);
}
