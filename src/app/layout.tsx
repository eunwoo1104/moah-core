import type { Metadata } from "next";
import Script from "next/script";

import Header from "@/components/header/Header";
import { GlobalMessageProvider } from "@/components/provider/GlobalMessageProvider";
import { SessionProvider } from "@/components/provider/SessionProvider";

import "./globals.css";

export const metadata: Metadata = {
  title: "MoAh",
  description: "Self-hosted media manager",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeScript = `
  let themeSet = localStorage.getItem('theme');
  if (!themeSet) {
    localStorage.setItem('theme', 'system');
    themeSet = 'system';
  }
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
  const root = document.documentElement;
  if ((themeSet === 'system' && systemTheme === "dark") || themeSet === 'dark') root.classList.toggle('dark', true);`;

  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body className="level-1-bg w-full min-h-screen font-normal text-base">
        <SessionProvider>
          <GlobalMessageProvider>
            {/* Header */}
            <Header />
            {/* Content */}
            <div className="content-pt content-px">
              <div className="content-w-limit">{children}</div>
            </div>
          </GlobalMessageProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
