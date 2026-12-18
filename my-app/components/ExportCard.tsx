"use client";

import React, { useMemo, useState } from "react";
import { Download, Link2, Share2 } from "lucide-react";
import { PersonaMode, WrappedProfile } from "@/types/wrapped";
import { BrandLogo } from "./BrandLogo";

interface ExportCardProps {
  profile: WrappedProfile;
  persona: PersonaMode;
}

export function ExportCard({ profile, persona }: ExportCardProps) {
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const isGirl = persona === "girl";

  const board = useMemo(
    () => profile.followingLeaderboard ?? [],
    [profile.followingLeaderboard]
  );
  const selfEntry = useMemo(
    () => board.find((e) => e.isSelf) ?? null,
    [board]
  );
  const maxBoardCommits = useMemo(
    () => Math.max(1, ...board.map((e) => e.commits2026)),
    [board]
  );
  const topContributed = profile.mostContributedRepo ?? null;

  const handleDownloadPoster = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const bg = isGirl ? "#FCF9F6" : "#FAF7F2";
      const fg = isGirl ? "#24191B" : "#1D1612";
      const muted = isGirl ? "#7D686C" : "#72645A";
      const accent = isGirl ? "#965248" : "#7A4B2A";
      const secondary = isGirl ? "#B87C6A" : "#A86C43";

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const grad = ctx.createRadialGradient(840, 260, 40, 840, 260, 560);
      grad.addColorStop(
        0,
        isGirl ? "rgba(184,124,106,0.18)" : "rgba(168,108,67,0.16)"
      );
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "rgba(29,22,18,0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(56, 56, canvas.width - 112, canvas.height - 112);

      ctx.fillStyle = accent;
      ctx.font = "600 22px Georgia, serif";
      ctx.fillText(
        `GitHub Wrapped 2026  ·  ${isGirl ? "Muse Edition" : "Atelier Edition"}`,
        96,
        122
      );

      ctx.fillStyle = fg;
      ctx.font = "italic 92px Georgia, serif";
      ctx.fillText(`@${profile.username}`, 96, 250);

      ctx.fillStyle = muted;
      ctx.font = "500 28px Georgia, serif";
      ctx.fillText(profile.archetypeTitle, 96, 308);

      ctx.strokeStyle = "rgba(29,22,18,0.12)";
      ctx.beginPath();
      ctx.moveTo(96, 354);
      ctx.lineTo(984, 354);
      ctx.stroke();

      const metrics = [
        {
          label: "2026 Contributions",
          val: profile.estimatedCommits.toLocaleString(),
        },
        {
          label: topContributed
            ? `Most Committed (${topContributed.name.slice(0, 18)})`
            : "PRs Raised",
          val: topContributed
            ? `${topContributed.commits2026.toLocaleString()} commits`
            : profile.pullRequestsCount.toLocaleString(),
        },
        {
          label: "Following Circle Rank",
          val: selfEntry ? `#${selfEntry.rank} / ${board.length}` : "#1",
        },
        { label: "Longest Streak", val: `${profile.longestStreakDays} Days` },
      ];

      metrics.forEach((m, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 96 + col * 450;
        const y = 440 + row * 190;

        ctx.fillStyle = muted;
        ctx.font = "500 20px sans-serif";
        ctx.fillText(m.label, x, y);

        ctx.fillStyle = idx === 0 ? accent : fg;
        ctx.font = "italic 64px Georgia, serif";
        ctx.fillText(m.val, x, y + 76);
      });

      ctx.strokeStyle = "rgba(29,22,18,0.12)";
      ctx.beginPath();
      ctx.moveTo(96, 800);
      ctx.lineTo(984, 800);
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.font = "600 22px sans-serif";
      ctx.fillText("2026 Following Commits Leaderboard", 96, 855);

      const boardRows =
        board.length > 0
          ? board.slice(0, 4)
          : [
              {
                rank: 1,
                username: profile.username,
                commits2026: profile.estimatedCommits,
                isSelf: true,
              },
            ];

      boardRows.forEach((entry, i) => {
        const y = 925 + i * 74;
        ctx.fillStyle = entry.isSelf ? accent : muted;
        ctx.font = "italic 24px Georgia, serif";
        ctx.fillText(String(entry.rank).padStart(2, "0"), 96, y);

        ctx.fillStyle = fg;
        ctx.font = entry.isSelf
          ? "700 28px Georgia, serif"
          : "500 26px Georgia, serif";
        ctx.fillText(
          `@${entry.username.slice(0, 22)}${entry.isSelf ? " (You)" : ""}`,
          156,
          y
        );

        ctx.fillStyle = accent;
        ctx.font = "500 22px sans-serif";
        ctx.fillText(`${entry.commits2026.toLocaleString()} commits`, 720, y);
      });

      ctx.fillStyle = muted;
      ctx.font = "500 18px sans-serif";
      ctx.fillText(
        `Top Language: ${profile.topLanguages[0]?.name || "TypeScript"}  ·  GitHub Wrapped 2026`,
        96,
        1254
      );

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${profile.username}-github-wrapped-2026.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const writeClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyShare = async () => {
    const rankStr = selfEntry
      ? `, #${selfEntry.rank} of ${board.length} in following circle`
      : "";
    const topProjStr = topContributed
      ? `, most committed to ${topContributed.name} (${topContributed.commits2026} commits)`
      : "";
    const shareText = `My 2026 GitHub Wrapped (${
      isGirl ? "Muse" : "Atelier"
    } Edition) — @${profile.username}: ${profile.estimatedCommits.toLocaleString()} contributions, ${profile.pullRequestsCount} PRs${topProjStr}${rankStr}. Archetype: ${profile.archetypeTitle}.`;
    if (await writeClipboard(shareText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/?u=${encodeURIComponent(
      profile.username
    )}`;
    if (await writeClipboard(shareUrl)) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="relative overflow-hidden rounded-2xl border hairline-border-strong bg-[var(--bg-primary)] p-5 sm:p-7 lg:p-8">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b hairline-border pb-3 text-xs">
          <span className="inline-flex items-center gap-2 font-editorial text-sm italic text-[var(--accent)]">
            <BrandLogo size={20} />
            <span>05 · 2026 Summary</span>
          </span>
          <span className="text-[var(--text-muted)]">
            @{profile.username} · 2026
          </span>
        </div>

        <div className="relative z-10 mt-4 grid gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8">
          {/* Left Monograph Identity, Key Totals & Download Actions */}
          <div className="flex flex-col justify-between">
            <div>
              <p data-reveal="" className="text-xs text-[var(--text-muted)]">
                {profile.location}
              </p>
              <h3
                data-reveal=""
                className="mt-1 font-editorial text-3xl italic leading-[1.02] sm:text-4xl"
              >
                {profile.archetypeTitle}
              </h3>
              <p
                data-reveal=""
                className="mt-2 max-w-md text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm"
              >
                {profile.archetypeQuote}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3.5 border-t hairline-border pt-4 sm:grid-cols-4 lg:grid-cols-2">
                <div data-reveal="">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    2026 Contributions
                    {profile.yoyGrowthPercent !== null && (
                      <span
                        data-count-to={profile.yoyGrowthPercent}
                        data-count-sign="signed"
                        data-count-suffix="% vs 2025"
                        className="ml-1.5 font-editorial italic text-[var(--accent)]"
                      >
                        {profile.yoyGrowthPercent >= 0
                          ? `+${profile.yoyGrowthPercent}%`
                          : `${profile.yoyGrowthPercent}%`}{" "}
                        vs 2025
                      </span>
                    )}
                  </p>
                  <p
                    data-count-to={profile.estimatedCommits}
                    className="mt-0.5 font-editorial text-2xl italic text-[var(--accent)] sm:text-3xl"
                  >
                    {profile.estimatedCommits.toLocaleString()}
                  </p>
                </div>
                <div data-reveal="">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Most Committed Project
                  </p>
                  <p className="mt-0.5 truncate font-editorial text-xl italic text-[var(--text-primary)] sm:text-2xl">
                    {topContributed ? (
                      <>
                        {topContributed.name} ·{" "}
                        <span data-count-to={topContributed.commits2026}>
                          {topContributed.commits2026.toLocaleString()}
                        </span>
                      </>
                    ) : (
                      <>
                        <span data-count-to={profile.pullRequestsCount}>
                          {profile.pullRequestsCount}
                        </span>{" "}
                        PRs
                      </>
                    )}
                  </p>
                </div>
                <div data-reveal="">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Following Rank
                  </p>
                  <p className="mt-0.5 font-editorial text-2xl italic text-[var(--text-primary)] sm:text-3xl">
                    <span
                      data-count-to={selfEntry?.rank ?? 1}
                      data-count-prefix="#"
                    >
                      #{selfEntry?.rank ?? 1}
                    </span>{" "}
                    <span className="text-sm not-italic text-[var(--text-muted)]">
                      /{" "}
                      <span data-count-to={Math.max(1, board.length)}>
                        {Math.max(1, board.length)}
                      </span>
                    </span>
                  </p>
                </div>
                <div data-reveal="">
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Longest Streak
                  </p>
                  <p
                    data-count-to={profile.longestStreakDays}
                    data-count-suffix=" Days"
                    className="mt-0.5 font-editorial text-2xl italic text-[var(--text-primary)] sm:text-3xl"
                  >
                    {profile.longestStreakDays} Days
                  </p>
                </div>
              </div>
            </div>

            <div data-reveal="" className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPoster}
                disabled={downloading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1F150F] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloading ? "Rendering..." : "Download Poster"}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center justify-center gap-2 rounded-full border hairline-border-strong px-4 py-2.5 text-xs font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>{copiedLink ? "Link Copied" : "Copy Link"}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center justify-center gap-2 rounded-full border hairline-border-strong px-4 py-2.5 text-xs font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{copied ? "Copied" : "Copy Text"}</span>
              </button>
            </div>
          </div>

          {/* Right Exposed 2026 Following Commits Leaderboard */}
          <div className="flex flex-col justify-between border-t hairline-border pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <div data-reveal="" className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="font-editorial text-sm italic text-[var(--accent)]">
                    2026 Following Leaderboard
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Commits ranked across builders you follow
                  </p>
                </div>
                <span
                  data-count-to={selfEntry?.rank ?? 1}
                  data-count-prefix="#"
                  className="font-editorial text-lg italic text-[var(--text-muted)]"
                >
                  #{selfEntry?.rank ?? 1}
                </span>
              </div>

              <div
                data-allow-scroll="true"
                className="mt-3 max-h-[min(14.5rem,30dvh)] divide-y divide-[var(--hairline)] overflow-y-auto overscroll-contain border-y hairline-border pr-1"
              >
                {board.slice(0, 6).map((entry) => {
                  const barPct = Math.max(
                    6,
                    Math.round((entry.commits2026 / maxBoardCommits) * 100)
                  );
                  return (
                    <div
                      key={entry.username}
                      data-stagger-row=""
                      className={`flex items-center gap-3 px-2 py-2.5 ${
                        entry.isSelf ? "bg-[var(--bg-elevated)]" : ""
                      }`}
                    >
                      <span
                        className={`w-6 shrink-0 font-editorial text-base italic ${
                          entry.rank === 1
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {String(entry.rank).padStart(2, "0")}
                      </span>

                      <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border hairline-border bg-[#1F150F] text-[10px] font-medium text-[#FAF7F2]">
                        {entry.avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={`/api/avatar?url=${encodeURIComponent(
                              entry.avatarUrl
                            )}`}
                            alt={entry.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          entry.username.charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <a
                            href={entry.profileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            @{entry.username}
                          </a>
                          {entry.isSelf && (
                            <span className="rounded-full bg-[#1F150F] px-1.5 py-0.5 text-[9px] text-[#E8C79B]">
                              you
                            </span>
                          )}
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                          <div
                            data-bar-fill=""
                            className="h-full rounded-full"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: entry.isSelf
                                ? "var(--accent)"
                                : "#1F150F",
                              opacity: entry.isSelf ? 1 : 0.42,
                            }}
                          />
                        </div>
                      </div>

                      <span
                        data-count-to={entry.commits2026}
                        className="shrink-0 font-editorial text-base italic text-[var(--text-primary)]"
                      >
                        {entry.commits2026.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>

              {board.length <= 1 && (
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  Follow more developers on GitHub to populate head-to-head
                  circle rankings here.
                </p>
              )}
            </div>

            {topContributed && (
              <div
                data-reveal=""
                className="mt-4 flex items-center justify-between border-t hairline-border pt-3 text-xs text-[var(--text-muted)]"
              >
                <span>Top 2026 project</span>
                <a
                  href={topContributed.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                >
                  {topContributed.fullName} ·{" "}
                  <strong
                    data-count-to={topContributed.commits2026}
                    data-count-suffix=" commits"
                    className="font-editorial text-sm italic text-[var(--accent)]"
                  >
                    {topContributed.commits2026.toLocaleString()} commits
                  </strong>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
