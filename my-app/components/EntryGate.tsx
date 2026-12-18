"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowRight, RotateCcw } from "lucide-react";
import { detectPersonaFromIdentity, parseGitHubUsername } from "@/lib/github";
import { PersonaMode, WrappedProfile } from "@/types/wrapped";
import { AsciiSculpture } from "./AsciiSculpture";
import { BrandLogo } from "./BrandLogo";

interface EntryGateProps {
  onFetchProfile: (
    rawInput: string
  ) => Promise<{ ok: true; profile: WrappedProfile } | { ok: false; error: string }>;
  onRevealProfile: (profile: WrappedProfile) => void;
  isLoading: boolean;
}

const enc = (name: string) => `/images/${encodeURIComponent(name)}`;

let tapCtx: AudioContext | null = null;
function playSubtleKeyTap(isGirl: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (!tapCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      tapCtx = new Ctx();
    }
    if (tapCtx.state === "suspended") {
      void tapCtx.resume();
    }
    const now = tapCtx.currentTime;
    const osc = tapCtx.createOscillator();
    const gain = tapCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isGirl ? 540 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
    gain.gain.setValueAtTime(0.018, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(gain);
    gain.connect(tapCtx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // Ignore audio context blocks
  }
}

export function EntryGate({
  onFetchProfile,
  onRevealProfile,
  isLoading,
}: EntryGateProps) {
  const [input, setInput] = useState("");
  const [hoveredSample, setHoveredSample] = useState<string | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [typingPulse, setTypingPulse] = useState(0);
  const [isUnwrapping, setIsUnwrapping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const curtainTopRef = useRef<HTMLDivElement | null>(null);
  const curtainBottomRef = useRef<HTMLDivElement | null>(null);

  const scene1Ref = useRef<HTMLDivElement | null>(null);
  const scene2Ref = useRef<HTMLDivElement | null>(null);
  const scene3Ref = useRef<HTMLDivElement | null>(null);
  const diptychLeftRef = useRef<HTMLDivElement | null>(null);
  const diptychRightRef = useRef<HTMLDivElement | null>(null);
  const scene4Ref = useRef<HTMLDivElement | null>(null);
  const introTlRef = useRef<gsap.core.Timeline | null>(null);
  const unsealRef = useRef<HTMLDivElement | null>(null);

  const activePreviewVibe: PersonaMode = useMemo(() => {
    const probe = hoveredSample || input;
    if (!probe.trim()) return "boy";
    const parsed = parseGitHubUsername(probe);
    return detectPersonaFromIdentity(parsed, parsed, "");
  }, [input, hoveredSample]);

  const parsedPreviewHandle = useMemo(
    () => parseGitHubUsername(input),
    [input]
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-persona", activePreviewVibe);
  }, [activePreviewVibe]);

  // 4-Beat Cinema Intro + Split Theater Curtains
  useEffect(() => {
    introTlRef.current?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        setIntroDone(true);
      },
    });
    introTlRef.current = tl;

    const scenes = [
      scene1Ref.current,
      scene2Ref.current,
      scene3Ref.current,
      scene4Ref.current,
    ];

    gsap.set(scenes, { opacity: 0, pointerEvents: "none" });
    gsap.set([curtainTopRef.current, curtainBottomRef.current], {
      yPercent: 0,
    });
    gsap.set(stageRef.current, { opacity: 1 });

    // SCENE 1: Late nights.
    if (scene1Ref.current) {
      const img = scene1Ref.current.querySelector(".scene-img");
      const text = scene1Ref.current.querySelector(".scene-word");
      tl.set(scene1Ref.current, { opacity: 1 }, 0)
        .fromTo(
          scene1Ref.current,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power4.out" },
          0
        )
        .fromTo(
          img,
          { scale: 1.16 },
          { scale: 1.02, duration: 1.0, ease: "power2.out" },
          0
        )
        .fromTo(
          text,
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.55, ease: "power4.out" },
          0.12
        )
        .to(
          scene1Ref.current,
          { scale: 0.94, opacity: 0, duration: 0.35, ease: "power2.in" },
          0.78
        );
    }

    // SCENE 2: Quiet focus.
    if (scene2Ref.current) {
      const img = scene2Ref.current.querySelector(".scene-img");
      const text = scene2Ref.current.querySelector(".scene-word");
      tl.set(scene2Ref.current, { opacity: 1 }, 0.88)
        .fromTo(
          scene2Ref.current,
          { clipPath: "inset(0% 100% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power4.out" },
          0.88
        )
        .fromTo(
          img,
          { scale: 1.14, xPercent: 4 },
          { scale: 1.02, xPercent: 0, duration: 0.95, ease: "power2.out" },
          0.88
        )
        .fromTo(
          text,
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.5, ease: "power4.out" },
          1.0
        )
        .to(
          scene2Ref.current,
          { scale: 0.94, opacity: 0, duration: 0.35, ease: "power2.in" },
          1.66
        );
    }

    // SCENE 3: Split-screen Diptych
    if (scene3Ref.current && diptychLeftRef.current && diptychRightRef.current) {
      const text = scene3Ref.current.querySelector(".scene-word");
      tl.set(scene3Ref.current, { opacity: 1 }, 1.76)
        .fromTo(
          diptychLeftRef.current,
          { xPercent: -105 },
          { xPercent: 0, duration: 0.62, ease: "power4.out" },
          1.76
        )
        .fromTo(
          diptychRightRef.current,
          { xPercent: 105 },
          { xPercent: 0, duration: 0.62, ease: "power4.out" },
          1.76
        )
        .fromTo(
          text,
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.5, ease: "power4.out" },
          1.96
        )
        .to(
          scene3Ref.current,
          { opacity: 0, scale: 1.05, duration: 0.35, ease: "power2.in" },
          2.62
        );
    }

    // SCENE 4: Your 2026, unwrapped.
    if (scene4Ref.current) {
      const img = scene4Ref.current.querySelector(".scene-img");
      const text = scene4Ref.current.querySelector(".scene-word");
      tl.set(scene4Ref.current, { opacity: 1 }, 2.72)
        .fromTo(
          scene4Ref.current,
          { clipPath: "inset(14% 14% 14% 14% round 24px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            duration: 0.65,
            ease: "power4.out",
          },
          2.72
        )
        .fromTo(
          img,
          { scale: 1.15 },
          { scale: 1.02, duration: 1.0, ease: "power2.out" },
          2.72
        )
        .fromTo(
          text,
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.55, ease: "power4.out" },
          2.88
        )
        .to(scene4Ref.current, { opacity: 0, duration: 0.32 }, 3.58);
    }

    // Split Theater Shutters Open
    if (curtainTopRef.current && curtainBottomRef.current) {
      tl.to(
        curtainTopRef.current,
        { yPercent: -102, duration: 0.72, ease: "power4.inOut" },
        3.62
      ).to(
        curtainBottomRef.current,
        { yPercent: 102, duration: 0.72, ease: "power4.inOut" },
        3.62
      );
    }

    return () => {
      tl.kill();
    };
  }, [replayCount]);

  // Minimal Landing Typography Entrance
  useEffect(() => {
    if (!introDone || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".landing-reveal",
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.09,
          ease: "power4.out",
        }
      );

      gsap.fromTo(
        ".landing-fade",
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          delay: 0.1,
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [introDone]);

  const handleInputChange = (val: string) => {
    setInput(val);
    setErrorMessage(null);
    setTypingPulse((p) => p + 1);
    const parsed = parseGitHubUsername(val);
    const vibe = detectPersonaFromIdentity(parsed, parsed, "");
    playSubtleKeyTap(vibe === "girl");
  };

  const handleReplayIntro = () => {
    setIntroDone(false);
    setReplayCount((c) => c + 1);
  };

  const handleSkipIntro = () => {
    introTlRef.current?.progress(1);
    setIntroDone(true);
  };

  const handleEnterExperience = async (rawValue: string) => {
    if (!rawValue.trim() || isLoading || isUnwrapping) return;
    setErrorMessage(null);
    setIsUnwrapping(true);

    const result = await onFetchProfile(rawValue.trim());
    if (!result.ok) {
      setIsUnwrapping(false);
      setErrorMessage(result.error);
      return;
    }

    if (unsealRef.current) {
      await new Promise<void>((resolve) => {
        gsap.fromTo(
          unsealRef.current,
          { clipPath: "inset(100% 0% 0% 0%)", opacity: 1 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.45,
            ease: "power4.inOut",
            onComplete: resolve,
          }
        );
      });
    }

    onRevealProfile(result.profile);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleEnterExperience(input);
  };

  const handleQuickTry = async (sample: string) => {
    setInput(sample);
    setTypingPulse((p) => p + 1);
    await handleEnterExperience(sample);
  };

  const hasInput = Boolean(input.trim());
  const inkFillPercent = Math.min(100, Math.max(hasInput ? 12 : 0, input.length * 4.5));

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[var(--bg-primary)] px-6 py-8 sm:px-14 sm:py-11"
    >
      {/* Subtle Ambient Warm Glow */}
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-3xl transition-colors duration-700"
        style={{
          background:
            activePreviewVibe === "girl"
              ? "radial-gradient(circle, rgba(184,124,106,0.22) 0%, transparent 68%)"
              : "radial-gradient(circle, rgba(168,108,67,0.2) 0%, transparent 68%)",
        }}
      />

      {/* ================================================================= */}
      {/* ACT I: 4-BEAT CINEMA INTRO + SPLIT THEATER CURTAINS               */}
      {/* ================================================================= */}
      {!introDone && (
        <div
          ref={stageRef}
          className="fixed inset-0 z-50 overflow-hidden select-none"
        >
          <div
            ref={curtainTopRef}
            className="absolute inset-x-0 top-0 h-1/2 bg-[#17110D]"
          />
          <div
            ref={curtainBottomRef}
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#17110D]"
          />

          {/* Scene 1 */}
          <div
            ref={scene1Ref}
            className="absolute inset-0 flex items-end overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enc("!_ Cat !.jpeg")}
              alt="Late nights"
              className="scene-img absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#140E0B]/85 via-[#140E0B]/25 to-transparent" />
            <div className="relative z-10 w-full px-6 pb-16 sm:px-16 sm:pb-20">
              <div className="reveal-mask">
                <p className="scene-word font-editorial text-[clamp(2.6rem,8.5vw,7rem)] italic leading-[1.12] text-[#FAF7F2]">
                  Late nights.
                </p>
              </div>
            </div>
          </div>

          {/* Scene 2 */}
          <div
            ref={scene2Ref}
            className="absolute inset-0 flex items-end overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enc("shadow girl infp black cat.jpeg")}
              alt="Quiet focus"
              className="scene-img absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#140E0B]/85 via-[#140E0B]/25 to-transparent" />
            <div className="relative z-10 w-full px-6 pb-16 sm:px-16 sm:pb-20">
              <div className="reveal-mask">
                <p className="scene-word font-editorial text-[clamp(2.6rem,8.5vw,7rem)] italic leading-[1.12] text-[#FAF7F2]">
                  Quiet focus.
                </p>
              </div>
            </div>
          </div>

          {/* Scene 3: Split-Screen Diptych */}
          <div
            ref={scene3Ref}
            className="absolute inset-0 flex items-end overflow-hidden"
          >
            <div className="absolute inset-0 grid grid-cols-2">
              <div
                ref={diptychLeftRef}
                className="relative h-full overflow-hidden border-r border-white/15"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={enc("_ (51).jpeg")}
                  alt="Flow"
                  className="h-full w-full object-cover"
                />
              </div>
              <div
                ref={diptychRightRef}
                className="relative h-full overflow-hidden"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={enc("_ (52).jpeg")}
                  alt="Deep work"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#140E0B]/85 via-[#140E0B]/20 to-transparent" />
            <div className="relative z-10 w-full px-6 pb-16 sm:px-16 sm:pb-20">
              <div className="reveal-mask">
                <p className="scene-word font-editorial text-[clamp(2.6rem,8.5vw,7rem)] italic leading-[1.12] text-[#FAF7F2]">
                  Every commit.
                </p>
              </div>
            </div>
          </div>

          {/* Scene 4 */}
          <div
            ref={scene4Ref}
            className="absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enc("#aesthetic.jpeg")}
              alt="Your 2026"
              className="scene-img absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-[#140E0B]/55" />
            <div className="relative z-10 w-full max-w-5xl px-6 text-center sm:px-12">
              <div className="reveal-mask">
                <p className="scene-word font-editorial text-[clamp(2.4rem,7.8vw,6.8rem)] italic leading-[1.14] text-[#FAF7F2] drop-shadow-[0_10px_35px_rgba(0,0,0,0.45)]">
                  Your 2026, unwrapped.
                </p>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 right-7 z-30">
            <button
              type="button"
              onClick={handleSkipIntro}
              className="rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-xs text-[#FAF7F2]/85 backdrop-blur-md transition-colors hover:border-white hover:text-white"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ACT II: ASCII OCTOCAT SCULPTURE + ULTRA-MINIMAL LANDING           */}
      {/* ================================================================= */}
      <div className="landing-stage relative z-20 flex min-h-[calc(100vh-5.5rem)] flex-col justify-between">
        {/* Whisper-Minimal Header */}
        <div className="landing-fade flex items-center justify-between text-xs text-[var(--text-muted)]">
          <BrandLogo size={24} withWordmark />
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={handleReplayIntro}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Replay Intro</span>
            </button>
            <span>2026</span>
          </div>
        </div>

        {/* Pure Centered Composition: Living ASCII Sculpture + Hairline Input */}
        <main className="mx-auto my-auto w-full max-w-2xl py-5 sm:py-8">
          {/* Interactive Fine-Art ASCII Octocat */}
          <div className="landing-fade mb-5 sm:mb-7">
            <AsciiSculpture
              persona={activePreviewVibe}
              typingPulse={typingPulse}
            />
          </div>

          <h1 className="space-y-1 font-kinetic text-[clamp(2.2rem,min(6vw,8.5dvh),4.75rem)] font-medium leading-[1.06] tracking-[-0.02em] text-[var(--text-primary)]">
            <span className="reveal-mask">
              <span className="landing-reveal inline-block">Drop your</span>
            </span>
            <span className="reveal-mask">
              <span className="landing-reveal inline-block">
                <em className="font-editorial font-normal italic text-[var(--accent)]">
                  handle
                </em>{" "}
                or link.
              </span>
            </span>
          </h1>

          {/* Tactile Ink-Reactive Input */}
          <form onSubmit={handleFormSubmit} className="landing-fade mt-7 sm:mt-10">
            <div className="relative flex items-center gap-3 pb-3.5">
              <input
                id="github-username"
                name="github-username"
                type="text"
                value={input}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="github.com/username"
                autoFocus
                className="min-w-0 flex-1 bg-transparent font-editorial text-2xl italic tracking-[0.01em] text-[var(--text-primary)] caret-[var(--accent)] placeholder:text-[var(--text-muted)]/35 focus:outline-none sm:text-4xl"
              />
              <button
                type="submit"
                disabled={isLoading || isUnwrapping || !hasInput}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-2.5 text-xs font-medium transition-colors duration-300 ${hasInput
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-[0_12px_28px_rgba(29,22,18,0.18)]"
                  : "border hairline-border text-[var(--text-muted)] opacity-55"
                  }`}
              >
                <span>{isLoading || isUnwrapping ? "Opening..." : "Enter"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              {/* Base hairline + Living Espresso Ink Fill */}
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1px] bg-[var(--hairline-strong)]" />
              <div
                className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] bg-[var(--accent)] transition-all duration-300 ease-out"
                style={{ width: `${inkFillPercent}%` }}
              />
            </div>

            {/* Live Identity Recognition Whisper / Error */}
            <div className="mt-3 flex min-h-[20px] items-center justify-between text-xs">
              {errorMessage ? (
                <span className="text-[#9E3B2B]">{errorMessage}</span>
              ) : (
                <span
                  className={`transition-all duration-300 ${parsedPreviewHandle.length >= 2
                    ? "translate-y-0 opacity-100 text-[var(--accent)]"
                    : "-translate-y-1 opacity-0"
                    }`}
                >
                  @{parsedPreviewHandle} · 2026
                </span>
              )}
            </div>
          </form>

          {/* Quiet Live GitHub Sample Links */}
          <div className="landing-fade mt-4 flex flex-wrap items-center gap-6 text-xs text-[var(--text-muted)]">
            {["gaearon", "cassidoo", "torvalds"].map((sample) => (
              <button
                key={sample}
                type="button"
                onMouseEnter={() => setHoveredSample(sample)}
                onMouseLeave={() => setHoveredSample(null)}
                onClick={() => handleQuickTry(sample)}
                disabled={isLoading || isUnwrapping}
                className="underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
              >
                {sample}
              </button>
            ))}
          </div>
        </main>

        <div aria-hidden="true" />
      </div>

      {/* ================================================================= */}
      {/* ACT III: UNSEALING TRANSITION CURTAIN ON SUBMIT                   */}
      {/* ================================================================= */}
      <div
        ref={unsealRef}
        style={{ clipPath: "inset(100% 0% 0% 0%)" }}
        className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#17110D] px-6 text-center text-[#FAF7F2]"
      >
        <p className="text-xs tracking-[0.14em] text-[#E8C79B]">
          2026 GitHub Wrapped
        </p>
        <p className="mt-3 font-editorial text-[clamp(2.8rem,8vw,6.2rem)] italic leading-[1.12]">
          @{parsedPreviewHandle || "archive"}
        </p>
        <p className="mt-3 text-xs text-[#FAF7F2]/60">Unsealing 2026…</p>
      </div>
    </div>
  );
}
