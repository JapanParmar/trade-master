import type { Metadata } from "next";
import SwingSpectrumModule from "@/components/desk/SwingSpectrumModule";

export const metadata: Metadata = {
    title: "Swing Spectrum — Trade Master Pro Desk",
    description:
        "Positional momentum scanner detecting 20-day high/low barrier breakouts and SMA20 trend transitions.",
};

export default function SwingSpectrumPage() {
    return <SwingSpectrumModule />;
}
