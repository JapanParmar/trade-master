import TerminalLoader from "@/components/TerminalLoader";

export default function MoneyFlowLoading() {
    return (
        <main className="flex flex-1 w-full items-center justify-center bg-[var(--bg-canvas)] p-4 sm:p-6">
            <TerminalLoader
                title="Loading Capital Flow Engine"
                subtitle="23 Sectors · 60fps Particle Sankey"
            />
        </main>
    );
}
