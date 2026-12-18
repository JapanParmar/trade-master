export interface DeskModuleNavItem {
    href: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    badge: string;
}

export const DESK_MODULES: DeskModuleNavItem[] = [
    {
        href: "/desk/option-clock",
        slug: "option-clock",
        title: "Option Clock",
        subtitle: "Time-sliced Call/Put flow",
        description:
            "Follow intraday Call and Put positioning across 15-minute slices to spot when institutional sentiment shifts.",
        badge: "OPTIONS",
    },
    {
        href: "/desk/option-apex",
        slug: "option-apex",
        title: "Option Apex",
        subtitle: "Candle-by-candle OI buildup",
        description:
            "Inspect candle-by-candle Long Buildup, Short Buildup, Short Covering, and Long Unwinding on NIFTY and BANKNIFTY.",
        badge: "INTRADAY",
    },
    {
        href: "/desk/market-pulse",
        slug: "market-pulse",
        title: "Market Pulse",
        subtitle: "Institutional R-Factor radar",
        description:
            "Surface active NSE F&O movers ranked by live R-Factor expansion, volume surge, and directional positioning.",
        badge: "LIVE NSE",
    },
    {
        href: "/desk/insider-strategy",
        slug: "insider-strategy",
        title: "Insider Strategy",
        subtitle: "Price + Vol + OI confluence",
        description:
            "Structured breakout, accumulation, and reversal setups complete with explicit trigger, target, and stop-loss levels.",
        badge: "STRUCTURE",
    },
    {
        href: "/desk/sector-scope",
        slug: "sector-scope",
        title: "Sector Scope",
        subtitle: "Momentum & top sector stocks",
        description:
            "Rank NSE sectors by average R-Factor and drill directly into each sector's strongest advancing constituents.",
        badge: "SECTORS",
    },
    {
        href: "/desk/swing-spectrum",
        slug: "swing-spectrum",
        title: "Swing Spectrum",
        subtitle: "20D barrier & trend breaks",
        description:
            "Track 20-day high breakouts, multi-week range expansions, and SMA20 trend reclaims across liquid equities.",
        badge: "SWING",
    },
];
