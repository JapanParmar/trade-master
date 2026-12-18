import type { Metadata } from "next";
import { Caveat, Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import AppNavbar from "@/components/AppNavbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const interTight = Inter_Tight({
    variable: "--font-open-runde",
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
});

const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
    weight: ["400", "500", "600"],
});

const caveat = Caveat({
    variable: "--font-the-doctor",
    subsets: ["latin"],
    weight: ["400", "600"],
});

const jetbrainsMono = JetBrains_Mono({
    variable: "--font-jetbrains",
    subsets: ["latin"],
    weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
    title: "Trade Master — Clinical Precision for Live NSE Market Flow",
    description:
        "Calm, high-conviction NSE analytics: live market breadth, 0–100 intraday confluence scanning, squarified treemap heatmaps, and sector-to-stock capital flow.",
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('trademaster-letters-theme');
    var useDark = saved === 'dark';
    var root = document.documentElement;
    if (useDark) root.classList.add('dark');
    else root.classList.remove('dark');
    root.dataset.theme = useDark ? 'dark' : 'light';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={`${interTight.variable} ${inter.variable} ${caveat.variable} ${jetbrainsMono.variable} h-full antialiased`}
        >
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
            </head>
            <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
                <ThemeProvider>
                    <AppNavbar />
                    <div className="flex-1 flex flex-col">{children}</div>
                </ThemeProvider>
            </body>
        </html>
    );
}
