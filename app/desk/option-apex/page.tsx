import type { Metadata } from "next";
import OptionApexModule from "@/components/desk/OptionApexModule";

export const metadata: Metadata = {
    title: "Option Apex — Trade Master Pro Desk",
    description:
        "Candle-by-candle intraday options positioning showing Long Buildup, Short Buildup, Short Covering, and Long Unwinding.",
};

export default function OptionApexPage() {
    return <OptionApexModule />;
}
