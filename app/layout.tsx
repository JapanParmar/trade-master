import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import AppNavbar from "@/components/AppNavbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
    variable: "--font-space",
    subsets: ["latin"],
    weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
    variable: "--font-jakarta",
    subsets: ["latin"],
    weight: ["500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
    variable: "--font-jetbrains",
    subsets: ["latin"],
    weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
    title: "Trade Master — Live NSE Market Heatmap & Institutional Money Flow",
    description:
        "Real-time NSE market breadth treemap heatmap and institutional sector-to-stock capital flow terminal powered by Yahoo Finance WebSocket streams.",
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('trademaster-theme');
    var useDark = saved ? saved === 'dark' : true;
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
            className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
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
