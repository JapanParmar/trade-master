import { Suspense } from "react";
import TradingViewHeatmap from "@/components/TradingViewHeatmap";

export default function HeatmapPage() {
    return (
        <main className="flex-1 w-full bg-[var(--bg-canvas)] p-2.5 text-[var(--text-primary)] sm:p-4">
            <Suspense
                fallback={
                    <div className="flex h-[calc(100dvh-136px)] min-h-[480px] items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--text-muted)] md:h-[calc(100dvh-92px)]">
                        Loading market heatmap...
                    </div>
                }
            >
                <TradingViewHeatmap />
            </Suspense>
        </main>
    );
}
