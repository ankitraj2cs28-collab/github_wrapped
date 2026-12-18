import type { Metadata } from "next";
import {
  Geist,
  Instrument_Serif,
  Newsreader,
} from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: "GitHub Wrapped 2026 — Editorial Archive",
  description:
    "2026 GitHub contributions, top projects, coding rhythm, and following leaderboard.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${instrumentSerif.variable} ${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF7F2] text-[#1D1612] selection:bg-[#7A4B2A] selection:text-[#FAF7F2]">
        {children}
      </body>
    </html>
  );
}
