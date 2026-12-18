export interface DeskModuleNavItem {
    href: string;
    slug: string;
    title: string;
    subtitle: string;
    badge: string;
}

export const DESK_MODULES: DeskModuleNavItem[] = [
    {
        href: "/desk/option-clock",
        slug: "option-clock",
        title: "Option Clock",
        subtitle: "Time-sliced Call/Put flow",
        badge: "OPTIONS",
    },
    {
        href: "/desk/option-apex",
        slug: "option-apex",
        title: "Option Apex",
        subtitle: "Candle-by-candle OI buildup",
        badge: "INTRADAY",
    },
    {
        href: "/desk/market-pulse",
        slug: "market-pulse",
        title: "Market Pulse",
        subtitle: "Big-player stock positioning",
        badge: "LIVE NSE",
    },
    {
        href: "/desk/insider-strategy",
        slug: "insider-strategy",
        title: "Insider Strategy",
        subtitle: "Price + Vol + OI confluence",
        badge: "STRUCTURE",
    },
    {
        href: "/desk/sector-scope",
        slug: "sector-scope",
        title: "Sector Scope",
        subtitle: "Momentum & top sector stocks",
        badge: "SECTORS",
    },
    {
        href: "/desk/swing-spectrum",
        slug: "swing-spectrum",
        title: "Swing Spectrum",
        subtitle: "20D barrier & trend breaks",
        badge: "SWING",
    },
];
