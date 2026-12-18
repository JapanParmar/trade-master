import { NextRequest, NextResponse } from "next/server";
import { fetchOnDemandNseQuote } from "@/lib/yahooServer";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const rawSymbol = searchParams.get("symbol") ?? "";

    if (!rawSymbol.trim()) {
        return NextResponse.json(
            { ok: false, error: "Query parameter `symbol` is required." },
            { status: 400 }
        );
    }

    try {
        const quote = await fetchOnDemandNseQuote(rawSymbol);
        if (!quote) {
            return NextResponse.json(
                {
                    ok: false,
                    error: `No active NSE quote found on Yahoo Finance for "${rawSymbol.trim().toUpperCase()}".`,
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            ok: true,
            fetchedAt: new Date().toISOString(),
            quote,
        });
    } catch {
        return NextResponse.json(
            { ok: false, error: "Failed to query Yahoo Finance." },
            { status: 502 }
        );
    }
}
