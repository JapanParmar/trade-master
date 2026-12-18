import type { Metadata } from "next";
import DeskHubClient from "@/components/desk/DeskHubClient";

export const metadata: Metadata = {
    title: "Pro Analytics Desk — Trade Master NSE Suite",
    description:
        "TradeFinder-style live NSE analytics desk featuring Index Mover, R-Factor Momentum, Option Clock, Option Apex, Market Pulse, Insider Strategy, Sector Scope, and Swing Spectrum.",
};

export default function DeskOverviewPage() {
    return <DeskHubClient />;
}
