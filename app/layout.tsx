import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Holiday Caption This",
  description: "Caption funny holiday photos, vote, and win 15 Bonusly.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
