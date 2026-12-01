import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Holiday Caption This 🎄",
  description: "Submit the funniest caption for a holiday photo, vote, and win 15 Bonusly!",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="snow" aria-hidden="true" />
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
