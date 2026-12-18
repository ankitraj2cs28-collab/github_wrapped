import React, { Suspense } from "react";
import type { Metadata } from "next";
import { WrappedExperience } from "@/components/WrappedExperience";

export const metadata: Metadata = {
  title: "GitHub Wrapped 2026",
  description:
    "2026 GitHub contributions, project breakdown, rhythm & following leaderboard.",
  openGraph: {
    title: "GitHub Wrapped 2026",
    description:
      "2026 GitHub contributions, project breakdown, rhythm & following leaderboard.",
    images: ["/api/og"],
  },
};

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh w-screen bg-[#FAF7F2]" aria-hidden="true" />
      }
    >
      <WrappedExperience />
    </Suspense>
  );
}
