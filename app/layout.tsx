import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TranslationProvider } from "@/components/i18n/translation-provider";
import { GlobalHeader } from "@/components/global/header";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { GlobalKeyboardShortcuts } from "@/components/navigation/keyboard-shortcuts";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Boss AI — AI Investment Intelligence",
  description:
    "Boss AI — AI Investment Intelligence. Premium AI-powered investment intelligence with real-time market analysis, sentiment signals, and AI-driven insights.",
  openGraph: {
    title: "Boss AI — AI Investment Intelligence",
    description:
      "Boss AI — AI Investment Intelligence. Premium AI-powered investment intelligence with real-time market analysis, sentiment signals, and AI-driven insights.",
  },
  twitter: {
    title: "Boss AI — AI Investment Intelligence",
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased ${inter.variable}`}>
      <body className="min-h-full bg-background font-sans text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-black"
        >
          Skip to content
        </a>
        <TranslationProvider>
          <GlobalHeader />
          <div id="main-content" className="pb-16 md:pb-0">{children}</div>
          <MobileBottomNav />
          <GlobalKeyboardShortcuts />
        </TranslationProvider>
      </body>
    </html>
  );
}
