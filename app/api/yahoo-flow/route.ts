import { NextResponse } from "next/server";
import {
    NSE_FLOW_UNIVERSE,
    type NseUniverseEntry,
    type YahooQuoteSnapshot,
} from "@/lib/yahooMoneyFlow";

interface YahooChartResponse {
    chart?: {
        result?: Array<{
            meta?: {
                regularMarketPrice?: number;
                previousClose?: number;
                chartPreviousClose?: number;
                regularMarketVolume?: number;
            };
            indicators?: {
                quote?: Array<{
                    volume?: Array<number | null>;
                    close?: Array<number | null>;
                }>;
            };
        }>;
    };
}

async function fetchYahooTickerSnapshot(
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

    const rawVolumes = (result?.indicators?.quote?.[0]?.volume ?? []).filter(
        (v): v is number => typeof v === "number" && v > 0
    );

    // Average the prior sessions (excluding the latest bar) for baseline RVOL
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

    return {
        yahooSymbol: entry.yahooSymbol,
        symbol: entry.symbol,
        sectorId: entry.sectorId,
        sectorName: entry.sectorName,
        price,
        previousClose,
        change,
        changePercent,
        dayVolume,
        avgVolume20d,
        liveBuyCr: 0,
        liveSellCr: 0,
        lastUpdatedMs: Date.now(),
    };
}

export async function GET() {
    const quotes: YahooQuoteSnapshot[] = [];
    const batchSize = 8;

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

    return NextResponse.json({
        ok: quotes.length > 0,
        count: quotes.length,
        fetchedAt: new Date().toISOString(),
        quotes,
    });
}