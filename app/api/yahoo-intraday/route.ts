import { NextRequest, NextResponse } from "next/server";

export interface LiveIntradayBar {
    timestampMs: number;
    timeIst: string;
    minutesIst: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

interface YahooIntradayResponse {
    chart?: {
        result?: Array<{
            meta?: {
                regularMarketPrice?: number;
                previousClose?: number;
                chartPreviousClose?: number;
            };
            timestamp?: number[];
            indicators?: {
                quote?: Array<{
                    open?: Array<number | null>;
                    high?: Array<number | null>;
                    low?: Array<number | null>;
                    close?: Array<number | null>;
                    volume?: Array<number | null>;
                }>;
            };
        }>;
    };
}

const INDEX_YAHOO_MAP: Record<string, string> = {
    NIFTY: "^NSEI",
    BANKNIFTY: "^NSEBANK",
    FINNIFTY: "^CNXFIN",
};

function toIstTimeParts(ms: number): { timeIst: string; minutesIst: number } {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).formatToParts(new Date(ms));

    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const hh = String(hour).padStart(2, "0");
    const mm = String(minute).padStart(2, "0");
    return {
        timeIst: `${hh}:${mm}`,
        minutesIst: hour * 60 + minute,
    };
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const indexKey = (searchParams.get("index") ?? "NIFTY").toUpperCase();
    const intervalParam = searchParams.get("interval") === "5m" ? "5m" : "15m";
    const yahooSymbol = INDEX_YAHOO_MAP[indexKey] ?? "^NSEI";

    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        yahooSymbol
    )}?range=1d&interval=${intervalParam}`;

    try {
        const res = await fetch(url, {
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                Accept: "application/json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(6000),
        });

        if (!res.ok) {
            return NextResponse.json(
                { ok: false, error: `Yahoo Finance HTTP ${res.status}`, bars: [] },
                { status: 502 }
            );
        }

        const json = (await res.json()) as YahooIntradayResponse;
        const result = json.chart?.result?.[0];
        const meta = result?.meta;
        const timestamps = result?.timestamp ?? [];
        const q = result?.indicators?.quote?.[0];

        if (!meta || !q || timestamps.length === 0) {
            return NextResponse.json(
                { ok: false, error: "No intraday bars returned", bars: [] },
                { status: 502 }
            );
        }

        const bars: LiveIntradayBar[] = [];
        for (let i = 0; i < timestamps.length; i++) {
            const o = q.open?.[i];
            const h = q.high?.[i];
            const l = q.low?.[i];
            const c = q.close?.[i];
            const v = q.volume?.[i] ?? 0;
            if (
                typeof o !== "number" ||
                typeof h !== "number" ||
                typeof l !== "number" ||
                typeof c !== "number"
            ) {
                continue;
            }
            const ms = timestamps[i] * 1000;
            const { timeIst, minutesIst } = toIstTimeParts(ms);
            bars.push({
                timestampMs: ms,
                timeIst,
                minutesIst,
                open: Number(o.toFixed(2)),
                high: Number(h.toFixed(2)),
                low: Number(l.toFixed(2)),
                close: Number(c.toFixed(2)),
                volume: typeof v === "number" && v > 0 ? v : 0,
            });
        }

        const spotPrice =
            meta.regularMarketPrice ??
            (bars.length > 0 ? bars[bars.length - 1].close : 0);
        const previousClose =
            meta.previousClose ?? meta.chartPreviousClose ?? spotPrice;
        const changePercent =
            previousClose > 0
                ? ((spotPrice - previousClose) / previousClose) * 100
                : 0;

        return NextResponse.json({
            ok: bars.length > 0,
            index: indexKey,
            yahooSymbol,
            interval: intervalParam,
            spotPrice,
            previousClose,
            changePercent,
            fetchedAt: new Date().toISOString(),
            bars,
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Failed to fetch live intraday index feed", bars: [] },
            { status: 502 }
        );
    }
}
