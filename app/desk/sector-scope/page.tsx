import type { Metadata } from "next";
import SectorScopeModule from "@/components/desk/SectorScopeModule";

export const metadata: Metadata = {
    title: "Sector Scope — Trade Master Pro Desk",
    description:
        "Sector momentum tracker highlighting leading NSE sectors and top constituent stocks with institutional activity.",
};

export default function SectorScopePage() {
    return <SectorScopeModule />;
}
