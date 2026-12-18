import { Suspense } from "react";
import TerminalLoader from "@/components/TerminalLoader";
import TradingViewHeatmap from "@/components/TradingViewHeatmap";

export default function HeatmapPage() {
    return (
        <main className="quant-grid-bg flex-1 w-full p-3 text-[var(--text-primary)] sm:p-5">
            <Suspense
                fallback={
                    <div className="letters-card flex h-[calc(100dvh-136px)] min-h-[500px] items-center justify-center md:h-[calc(100dvh-92px)]">
                        <TerminalLoader
                            title="Building Quant Pulse Matrix"
                            subtitle="205 NSE Constituents · Squarified Treemap"
                        />
                    </div>
                }
            >
                <TradingViewHeatmap />
            </Suspense>
        </main>
    );
}
