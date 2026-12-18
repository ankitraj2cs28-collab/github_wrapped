import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { fetchGitHubWrapped, parseGitHubUsername } from "@/lib/github";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const rawUser = searchParams.get("u") || searchParams.get("username") || "";
  const cleanUser = parseGitHubUsername(rawUser) || "ankit-archive";

  let commitsText = "—";
  let topProjectText = "Public Archive";
  let streakText = "—";
  let yoyText = "";

  try {
    const profile = await fetchGitHubWrapped(cleanUser);
    commitsText = profile.estimatedCommits.toLocaleString();
    if (profile.mostContributedRepo) {
      topProjectText = `${profile.mostContributedRepo.name} (${profile.mostContributedRepo.commits2026} commits)`;
    }
    streakText = `${profile.longestStreakDays} days`;
    if (profile.yoyGrowthPercent !== null) {
      const sign = profile.yoyGrowthPercent >= 0 ? "+" : "";
      yoyText = `${sign}${profile.yoyGrowthPercent}% vs 2025`;
    }
  } catch {
    // Graceful editorial fallback when GitHub is temporarily unreachable
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF7F2",
          color: "#1D1612",
          padding: "56px 68px",
          fontFamily: "Georgia, serif",
          border: "1px solid rgba(29,22,18,0.14)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(29,22,18,0.12)",
            paddingBottom: "20px",
            fontSize: "20px",
            color: "#72645A",
          }}
        >
          <span style={{ color: "#7A4B2A", fontStyle: "italic" }}>
            GitHub Wrapped · 2026
          </span>
          <span>@{cleanUser}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ fontSize: "76px", fontStyle: "italic", lineHeight: 1.02 }}>
            @{cleanUser}
          </div>
          <div style={{ fontSize: "28px", color: "#72645A" }}>
            2026 contributions, projects &amp; engineering rhythm
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(29,22,18,0.12)",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#72645A" }}>
              2026 Contributions {yoyText ? `(${yoyText})` : ""}
            </span>
            <span
              style={{
                fontSize: "48px",
                fontStyle: "italic",
                color: "#7A4B2A",
              }}
            >
              {commitsText}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#72645A" }}>
              Most Committed Project
            </span>
            <span style={{ fontSize: "34px", fontStyle: "italic" }}>
              {topProjectText}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#72645A" }}>
              Longest Streak
            </span>
            <span style={{ fontSize: "34px", fontStyle: "italic" }}>
              {streakText}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
