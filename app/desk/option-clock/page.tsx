import type { Metadata } from "next";
import OptionClockModule from "@/components/desk/OptionClockModule";

export const metadata: Metadata = {
    title: "Option Clock — Trade Master Pro Desk",
    description:
        "Interactive market-day clock showing Call & Put buying and selling activity by major players across intraday time slices.",
};

export default function OptionClockPage() {
    return <OptionClockModule />;
}
