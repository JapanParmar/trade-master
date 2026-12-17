import TerminalLoader from "@/components/TerminalLoader";

export default function HeatmapLoading() {
    return (
        <main className="flex flex-1 w-full items-center justify-center bg-[var(--bg-canvas)] p-3 sm:p-4">
            <TerminalLoader
                title="Building Quant Pulse Matrix"
                subtitle="45 NSE Constituents · Squarified Treemap"
            />
        </main>
    );
}
