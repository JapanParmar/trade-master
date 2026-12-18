import { Suspense } from "react";
import TerminalLoader from "@/components/TerminalLoader";
import TradingViewHeatmap from "@/components/TradingViewHeatmap";

export default function HeatmapPage() {
    return (
        <main className="flex-1 w-full bg-[var(--bg-canvas)] p-2.5 text-[var(--text-primary)] sm:p-4">
            <Suspense
                fallback={
                    <div className="flex h-[calc(100dvh-136px)] min-h-[500px] items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:h-[calc(100dvh-92px)]">
                        <TerminalLoader
                            title="Building Quant Pulse Matrix"
                            subtitle="205 NSE F&O Constituents · Squarified Treemap"
                        />
                    </div>
                }
            >
                <TradingViewHeatmap />
            </Suspense>
        </main>
    );
}
