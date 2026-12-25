import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource/zilla-slab/500.css";
import "@fontsource/zilla-slab/700.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";

export const metadata: Metadata = { title: "Münzapp", description: "Münzen erfassen, einordnen und bewerten" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#12333a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <header className="top">
          <Link href="/" className="brand">Münzapp</Link>
          <Link href="/einstellungen">Einstellungen</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
