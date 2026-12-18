import type { Metadata } from "next";
import { Suspense } from "react";
import TerminalLoader from "@/components/TerminalLoader";
import HighProbabilityScanner from "@/components/scanner/HighProbabilityScanner";

export const metadata: Metadata = {
    title: "High Probability Scanner — Trade Master",
    description:
        "Intraday confluence scanner grading NSE equities 0–100 across Relative Strength vs Nifty, Volume Expansion, OI Buildup, Price Structure, and Sector Strength.",
};

export default function ScannerPage() {
    return (
        <main className="quant-grid-bg flex-1 w-full px-4 py-6 text-[var(--text-primary)] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1360px]">
                <Suspense
                    fallback={
                        <div className="letters-card flex min-h-[520px] items-center justify-center">
                            <TerminalLoader
                                title="Initializing High Probability Scanner"
                                subtitle="205 NSE Equities · Multi-Factor Confluence Engine"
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
