import type { Metadata } from "next";
import InsiderStrategyModule from "@/components/desk/InsiderStrategyModule";

export const metadata: Metadata = {
    title: "Insider Strategy — Trade Master Pro Desk",
    description:
        "3-pillar market structure analyzer combining Price movement, Volume growth, and Open Interest growth.",
};

export default function InsiderStrategyPage() {
    return <InsiderStrategyModule />;
}
