import {
    NSE_FLOW_UNIVERSE,
    NSE_UNIVERSE_BY_YAHOO,
    type NiftyBenchmarkSnapshot,
    type NseUniverseEntry,
    type YahooQuoteSnapshot,
} from "@/lib/yahooMoneyFlow";

interface YahooChartResponse {
    chart?: {
        result?: Array<{
            meta?: {
                longName?: string;
                shortName?: string;
                regularMarketPrice?: number;
                previousClose?: number;
                chartPreviousClose?: number;
                regularMarketVolume?: number;
                regularMarketDayHigh?: number;
                regularMarketDayLow?: number;
                regularMarketOpen?: number;
            };
            indicators?: {
                quote?: Array<{
                    open?: Array<number | null>;
                    high?: Array<number | null>;
                    low?: Array<number | null>;
                    volume?: Array<number | null>;
                    close?: Array<number | null>;
                }>;
            };
        }>;
    };
}

export interface CachedUniversePayload {
    ok: boolean;
    count: number;
    cached: boolean;
    fetchedAt: string;
    nifty: NiftyBenchmarkSnapshot | null;
    quotes: YahooQuoteSnapshot[];
}

const CACHE_TTL_MS = 15_000;
let cachedResult: { payload: CachedUniversePayload; expiresAtMs: number } | null = null;
let inflightPromise: Promise<CachedUniversePayload> | null = null;

function getLastValidNumber(
    arr: Array<number | null> | undefined,
    offsetFromEnd = 1
): number | undefined {
    if (!arr || arr.length === 0) return undefined;
    let seen = 0;
    for (let i = arr.length - 1; i >= 0; i--) {
        const val = arr[i];
        if (typeof val === "number" && Number.isFinite(val) && val > 0) {
            seen += 1;
            if (seen === offsetFromEnd) return val;
        }
    }
    return undefined;
}

export async function fetchNiftyBenchmark(): Promise<NiftyBenchmarkSnapshot | null> {
    try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
            "^NSEI"
        )}?range=5d&interval=1d`;
        const res = await fetch(url, {
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                Accept: "application/json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as YahooChartResponse;
        const meta = json.chart?.result?.[0]?.meta;
        if (!meta || typeof meta.regularMarketPrice !== "number") return null;

        const price = meta.regularMarketPrice;
        const previousClose = meta.previousClose ?? meta.chartPreviousClose ?? price;
        const change = price - previousClose;
        const changePercent = previousClose > 0 ? (change / previousClose) * 100 : 0;

        return {
            symbol: "^NSEI",
            price,
            previousClose,
            change,
            changePercent,
            lastUpdatedMs: Date.now(),
        };
    } catch {
        return null;
    }
}

export async function fetchYahooTickerSnapshot(
    entry: NseUniverseEntry
): Promise<YahooQuoteSnapshot | null> {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        entry.yahooSymbol
    )}?range=1mo&interval=1d`;

    const res = await fetch(url, {
        headers: {
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5500),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as YahooChartResponse;
    const result = json.chart?.result?.[0];
    const meta = result?.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;

    const price = meta.regularMarketPrice;
    const previousClose =
        meta.previousClose ?? meta.chartPreviousClose ?? price;
    const change = price - previousClose;
    const changePercent =
        previousClose > 0 ? (change / previousClose) * 100 : 0;

    const quoteSeries = result?.indicators?.quote?.[0];
    const rawVolumes = (quoteSeries?.volume ?? []).filter(
        (v): v is number => typeof v === "number" && v > 0
    );

    const historicalVolumes =
        rawVolumes.length > 1 ? rawVolumes.slice(0, -1) : rawVolumes;
    const avgVolume20d =
        historicalVolumes.length > 0
            ? Math.round(
                  historicalVolumes.reduce((a, b) => a + b, 0) /
                      historicalVolumes.length
              )
            : Math.max(1, meta.regularMarketVolume ?? 100_000);

    const dayVolume =
        meta.regularMarketVolume ??
        (rawVolumes.length > 0 ? rawVolumes[rawVolumes.length - 1] : avgVolume20d);

    const open =
        meta.regularMarketOpen ??
        getLastValidNumber(quoteSeries?.open, 1) ??
        previousClose;
    const high =
        meta.regularMarketDayHigh ??
        getLastValidNumber(quoteSeries?.high, 1) ??
        Math.max(price, open);
    const low =
        meta.regularMarketDayLow ??
        getLastValidNumber(quoteSeries?.low, 1) ??
        Math.min(price, open);
    const prevHigh = getLastValidNumber(quoteSeries?.high, 2) ?? high;
    const prevLow = getLastValidNumber(quoteSeries?.low, 2) ?? low;

    const validHighs = (quoteSeries?.high ?? []).filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0
    );
    const validLows = (quoteSeries?.low ?? []).filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0
    );
    const validCloses = (quoteSeries?.close ?? []).filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0
    );

    const priorHighs = validHighs.length > 1 ? validHighs.slice(0, -1) : validHighs;
    const priorLows = validLows.length > 1 ? validLows.slice(0, -1) : validLows;
    const high20d = priorHighs.length > 0 ? Math.max(...priorHighs) : high;
    const low20d = priorLows.length > 0 ? Math.min(...priorLows) : low;
    const smaWindow = validCloses.slice(-20);
    const sma20 =
        smaWindow.length > 0
            ? Number(
                  (
                      smaWindow.reduce((sum, val) => sum + val, 0) /
                      smaWindow.length
                  ).toFixed(2)
              )
            : previousClose;

    return {
        yahooSymbol: entry.yahooSymbol,
        symbol: entry.symbol,
        name: meta.longName ?? meta.shortName ?? entry.symbol,
        sectorId: entry.sectorId,
        sectorName: entry.sectorName,
        isFnO: entry.isFnO ?? true,
        price,
        previousClose,
        change,
        changePercent,
        dayVolume,
        avgVolume20d,
        open,
        high,
        low,
        prevHigh,
        prevLow,
        high20d,
        low20d,
        sma20,
        liveBuyCr: 0,
        liveSellCr: 0,
        lastUpdatedMs: Date.now(),
    };
}

/**
 * Fetches an on-demand `.NS` ticker snapshot, reusing universe metadata if present.
 */
export async function fetchOnDemandNseQuote(
    rawTicker: string
): Promise<YahooQuoteSnapshot | null> {
    const cleaned = rawTicker.trim().toUpperCase().replace(/\.NS$/i, "");
    if (!/^[A-Z0-9&-]{1,24}$/.test(cleaned)) {
        return null;
    }
    const yahooSymbol = `${cleaned}.NS`;
    const known = NSE_UNIVERSE_BY_YAHOO.get(yahooSymbol);
    const entry: NseUniverseEntry = known ?? {
        yahooSymbol,
        symbol: cleaned,
        sectorId: "custom",
        sectorName: "Custom Lookup",
        isFnO: false,
    };

    return fetchYahooTickerSnapshot(entry);
}

/**
 * Fetches the 200+ NSE F&O universe with a 15-second in-memory TTL cache and
 * in-flight request coalescing to avoid redundant Yahoo Finance API bursts.
 */
export async function getCachedFlowUniverseSnapshot(
    forceRefresh = false
): Promise<CachedUniversePayload> {
    const now = Date.now();
    if (!forceRefresh && cachedResult && cachedResult.expiresAtMs > now) {
        return { ...cachedResult.payload, cached: true };
    }

    if (inflightPromise) {
        return inflightPromise;
    }

    inflightPromise = (async () => {
        const quotes: YahooQuoteSnapshot[] = [];
        const batchSize = 20;
        const niftyPromise = fetchNiftyBenchmark();

        for (let i = 0; i < NSE_FLOW_UNIVERSE.length; i += batchSize) {
            const batch = NSE_FLOW_UNIVERSE.slice(i, i + batchSize);
            const settled = await Promise.allSettled(
                batch.map((entry) => fetchYahooTickerSnapshot(entry))
            );
            for (const item of settled) {
                if (item.status === "fulfilled" && item.value) {
                    quotes.push(item.value);
                }
            }
        }

        const nifty = await niftyPromise;
        const payload: CachedUniversePayload = {
            ok: quotes.length > 0,
            count: quotes.length,
            cached: false,
            fetchedAt: new Date().toISOString(),
            nifty,
            quotes,
        };

        if (payload.ok) {
            cachedResult = {
                payload,
                expiresAtMs: Date.now() + CACHE_TTL_MS,
            };
        }

        return payload;
    })();

    try {
        return await inflightPromise;
    } finally {
        inflightPromise = null;
    }
}
