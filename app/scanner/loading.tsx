import TerminalLoader from "@/components/TerminalLoader";

export default function ScannerLoading() {
    return (
        <main className="flex flex-1 w-full items-center justify-center bg-[var(--bg-canvas)] p-4 sm:p-6">
            <TerminalLoader
                title="Loading High Probability Scanner"
                subtitle="205 NSE F&O Equities · Confluence Scoring Engine"
            />
        </main>
    );
}
