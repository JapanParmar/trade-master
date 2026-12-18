import type { Metadata } from "next";
import MarketPulseModule from "@/components/desk/MarketPulseModule";

export const metadata: Metadata = {
    title: "Market Pulse — Trade Master Pro Desk",
    description:
        "Live NSE scanner ranking stocks where big players are actively building intraday positions.",
};

export default function MarketPulsePage() {
    return <MarketPulseModule />;
}
