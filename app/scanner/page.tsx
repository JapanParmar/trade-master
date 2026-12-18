import type { Metadata } from "next";
import { Suspense } from "react";
import TerminalLoader from "@/components/TerminalLoader";
import HighProbabilityScanner from "@/components/scanner/HighProbabilityScanner";

export const metadata: Metadata = {
    title: "High Probability Scanner — Trade Master NSE Desk",
    description:
        "Institutional intraday confluence scanner scoring NSE equities across Relative Strength vs Nifty, Volume Expansion, OI Buildup, Price Structure, and Sector Strength.",
};

export default function ScannerPage() {
    return (
        <main className="quant-grid-bg flex-1 w-full px-3 py-5 text-[var(--text-primary)] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1440px]">
                <Suspense
                    fallback={
                        <div className="flex min-h-[520px] items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                            <TerminalLoader
                                title="Initializing High Probability Scanner"
                                subtitle="205 NSE F&O Equities · Multi-Factor Confluence Engine"
                            />
                        </div>
                    }
                >
                    <HighProbabilityScanner />
                </Suspense>
            </div>
        </main>
    );
}
