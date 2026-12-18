import { NextRequest, NextResponse } from "next/server";
import { getCachedFlowUniverseSnapshot } from "@/lib/yahooServer";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get("refresh") === "1";

    const payload = await getCachedFlowUniverseSnapshot(forceRefresh);
    return NextResponse.json(payload);
}
