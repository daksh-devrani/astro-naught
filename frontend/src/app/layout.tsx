import type { Metadata } from "next";
import "./globals.css";
import { UserProvider } from "@/context/UserContext";

export const metadata: Metadata = {
  title: "Astro-Naught OS — Deterministic Vedic & KP Astrology",
  description:
    "Deterministic Vedic Jyotish, Krishnamurti Paddhati (KP), Synastry, Daily Panchang, and Multi-Agent Astrological OS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-[#F5F6F8] text-[#0D1117]">
        <UserProvider>{children}</UserProvider>
      </body>
    </html>
  );
}
