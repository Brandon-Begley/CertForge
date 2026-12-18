import { GeistMono } from "geist/font/mono";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/theme-provider";
import "@fontsource-variable/roboto";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CertForge", template: "%s · CertForge" },
  description: "Self-hosted certification learning platform",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0d0d10",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning className={GeistMono.variable}>
      <body>
        <ThemeProvider nonce={nonce}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
