import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/lib/providers/ThemeProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "JSA — JavaScript Analytics",
    template: "%s · JSA",
  },
  description:
    "JSA is a local-first analytics platform for importing tabular data, preparing it, analysing it with Numiq, and building visualizations and reports with Numviz.",
  applicationName: "JSA",
  keywords: ["analytics", "data analysis", "statistics", "visualizations", "reports", "Numiq", "Numviz", "CSV", "local-first"],
  authors: [{ name: "JSA", url: "https://github.com/munachi-me/JSA" }],
  creator: "munachi-me",
  publisher: "JSA",
  category: "Analytics",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "JSA — JavaScript Analytics",
    description:
      "A local-first analytics platform: import data, prepare it, analyse it with Numiq, and visualise it with Numviz.",
    type: "website",
    siteName: "JSA",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "JSA — JavaScript Analytics",
    description: "Local-first analytics with Numiq and Numviz.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('jsa-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
