import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/noto-sans-symbols-2/symbols-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Checkback",
  description: "Check back on your chess year. January \u2014 November 2026.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}