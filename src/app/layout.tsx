import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

function metadataBaseUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL ?? "https://consent.smarkitals.in";
  try {
    return new URL(raw);
  } catch {
    return new URL("https://consent.smarkitals.in");
  }
}

export const metadata: Metadata = {
  title: {
    default: "Smarkitals Strategist LLP — Consent",
    template: "%s — Smarkitals Strategist LLP",
  },
  description:
    "Smarkitals Strategist LLP — chartered accountancy and income tax compliance with a disciplined consent process.",
  metadataBase: metadataBaseUrl(),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.variable} ${sourceSerif.variable} min-h-screen bg-[var(--surface-ivory)] font-sans antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
