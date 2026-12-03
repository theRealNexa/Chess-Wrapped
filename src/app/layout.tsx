import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chess Wrapped",
  description: "Your chess year, wrapped. January \u2014 November 2026.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}