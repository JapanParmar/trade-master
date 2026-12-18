import TerminalLoader from "@/components/TerminalLoader";

export default function RootLoading() {
    return (
        <main className="quant-grid-bg flex flex-1 items-center justify-center p-4">
            <TerminalLoader
                title="Initializing Trade Master"
                subtitle="Loading NSE Terminal & Live Market Pulse"
            />
        </main>
    );
}
