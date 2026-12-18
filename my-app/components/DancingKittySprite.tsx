"use client";

import React, { useEffect, useRef, useState } from "react";

export interface KittyPhysicsSnapshot {
  x: number;
  v: number;
  facingLeft: boolean;
  impactScale: number;
  distance: number;
  settledTicks: number;
  leanAngle: number;
}

interface DancingKittySpriteProps {
  /** Optional live 60fps physics snapshot ref for zero-re-render ASCII gait & squash-stretch */
  physicsRef?: React.RefObject<KittyPhysicsSnapshot | null>;
  isMoving?: boolean;
  facingLeft?: boolean;
  size?: "sm" | "md";
  className?: string;
}

// Hand-crafted directional 13-col ASCII running frames (fixed column width = zero horizontal jitter)
const RUN_RIGHT_FRAMES = [
  [
    "      /\\_/\\  ",
    " ~___( •ω• )>",
    "  (_______)  ",
    "  /       \\  ",
  ].join("\n"),
  [
    "      /\\_/\\  ",
    "~____( •ω• )>",
    "  (_______)  ",
    "   |     /   ",
  ].join("\n"),
  [
    "      /\\_/\\  ",
    " ~___( •ω• )>",
    "   (_____)   ",
    "    \\   /    ",
  ].join("\n"),
  [
    "      /\\_/\\  ",
    "~____( ^ω^ )>",
    "  (_______)  ",
    "   \\     |   ",
  ].join("\n"),
];

const RUN_LEFT_FRAMES = [
  [
    "  /\\_/\\      ",
    "<( •ω• )___~ ",
    "  (_______)  ",
    "  /       \\  ",
  ].join("\n"),
  [
    "  /\\_/\\      ",
    "<( •ω• )____~",
    "  (_______)  ",
    "   \\     |   ",
  ].join("\n"),
  [
    "  /\\_/\\      ",
    "<( •ω• )___~ ",
    "   (_____)   ",
    "    \\   /    ",
  ].join("\n"),
  [
    "  /\\_/\\      ",
    "<( ^ω^ )____~",
    "  (_______)  ",
    "   |     /   ",
  ].join("\n"),
];

const IDLE_DANCE_FRAMES = [
  [
    "    /\\_/\\    ",
    "   ( •ω• )   ",
    "   /|   |\\  ~",
    "    (_|_)    ",
  ].join("\n"),
  [
    "    /\\_/\\    ",
    "   ( •ω• )   ",
    "   \\|   |\\ ~ ",
    "    (_|_)    ",
  ].join("\n"),
  [
    "    /\\_/\\    ",
    "   ( ^ω^ )   ",
    "   /|   |/  ~",
    "    (_|_)    ",
  ].join("\n"),
  [
    "    /\\_/\\    ",
    "   ( •ω• )   ",
    "   \\|   |/ ~ ",
    "    (_|_)    ",
  ].join("\n"),
];

const MINI_IDLE_FRAMES = [
  [
    "  /\\_/\\   ",
    " ( •ω• )  ",
    " o(   )o~ ",
  ].join("\n"),
  [
    "  /\\_/\\   ",
    " ( •ω• )  ",
    " ~(   )o  ",
  ].join("\n"),
  [
    "  /\\_/\\   ",
    " ( ^ω^ )  ",
    " o(   )o~ ",
  ].join("\n"),
  [
    "  /\\_/\\   ",
    " ( •ω• )  ",
    " ~(   )o  ",
  ].join("\n"),
];

const MINI_RUN_RIGHT_FRAMES = [
  [
    "   /\\_/\\  ",
    " ~( •ω• )>",
    "   /   \\  ",
  ].join("\n"),
  [
    "   /\\_/\\  ",
    "  ~(•ω• )>",
    "   \\   /  ",
  ].join("\n"),
];

const MINI_RUN_LEFT_FRAMES = [
  [
    "  /\\_/\\   ",
    "<( •ω• )~ ",
    "  /   \\   ",
  ].join("\n"),
  [
    "  /\\_/\\   ",
    "<( •ω•)~  ",
    "  \\   /   ",
  ].join("\n"),
];

export function DancingKittySprite({
  physicsRef,
  isMoving = false,
  facingLeft = false,
  size = "md",
  className = "",
}: DancingKittySpriteProps) {
  const [idleIdx, setIdleIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const leftDustRef = useRef<HTMLSpanElement | null>(null);
  const rightDustRef = useRef<HTMLSpanElement | null>(null);

  // Fallback interval mode when not bound to a live physicsRef (e.g. bottom progress bar)
  useEffect(() => {
    if (physicsRef) return;
    const intervalMs = isMoving ? 115 : 280;
    const id = window.setInterval(() => {
      setIdleIdx((prev) => (prev + 1) % IDLE_DANCE_FRAMES.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [physicsRef, isMoving]);

  // 60fps direct-DOM gait & squash-stretch sync when driven by ribbon physics
  useEffect(() => {
    if (!physicsRef) return;

    let rafId = 0;
    let lastArt = "";

    const syncAsciiGait = (timeMs: number) => {
      const phys = physicsRef.current;
      if (phys && wrapRef.current && preRef.current) {
        const absV = Math.abs(phys.v);
        const isSprinting = absV > 2.2;

        const sy = Math.max(0.88, Math.min(1.08, phys.impactScale));
        const sx = 2 - sy;
        wrapRef.current.style.transform = `scale(${sx.toFixed(
          3
        )}, ${sy.toFixed(3)})`;

        let nextArt: string;
        let stepIdx = 0;

        if (isSprinting) {
          stepIdx = Math.abs(Math.floor(phys.distance * 0.58)) % 4;
          nextArt = phys.facingLeft
            ? RUN_LEFT_FRAMES[stepIdx]
            : RUN_RIGHT_FRAMES[stepIdx];
        } else {
          stepIdx = Math.floor(timeMs / 280) % IDLE_DANCE_FRAMES.length;
          nextArt = IDLE_DANCE_FRAMES[stepIdx];
        }

        if (nextArt !== lastArt) {
          lastArt = nextArt;
          preRef.current.textContent = nextArt;
        }

        const fastEnough = absV > 10;
        if (leftDustRef.current && rightDustRef.current) {
          if (fastEnough && !phys.facingLeft) {
            leftDustRef.current.textContent = stepIdx % 2 === 0 ? "·*~" : "*· ";
            leftDustRef.current.style.opacity = Math.min(
              0.85,
              (absV - 9) / 22
            ).toFixed(2);
            rightDustRef.current.style.opacity = "0";
          } else if (fastEnough && phys.facingLeft) {
            rightDustRef.current.textContent =
              stepIdx % 2 === 0 ? "~*·" : " ·*";
            rightDustRef.current.style.opacity = Math.min(
              0.85,
              (absV - 9) / 22
            ).toFixed(2);
            leftDustRef.current.style.opacity = "0";
          } else {
            leftDustRef.current.style.opacity = "0";
            rightDustRef.current.style.opacity = "0";
          }
        }
      }

      rafId = requestAnimationFrame(syncAsciiGait);
    };

    rafId = requestAnimationFrame(syncAsciiGait);
    return () => cancelAnimationFrame(rafId);
  }, [physicsRef]);

  const frameIdxSm = idleIdx % 2;
  const initialArt = physicsRef
    ? IDLE_DANCE_FRAMES[0]
    : size === "sm"
    ? isMoving
      ? facingLeft
        ? MINI_RUN_LEFT_FRAMES[frameIdxSm]
        : MINI_RUN_RIGHT_FRAMES[frameIdxSm]
      : MINI_IDLE_FRAMES[idleIdx]
    : isMoving
    ? facingLeft
      ? RUN_LEFT_FRAMES[idleIdx]
      : RUN_RIGHT_FRAMES[idleIdx]
    : IDLE_DANCE_FRAMES[idleIdx];

  return (
    <div
      ref={wrapRef}
      style={{ transformOrigin: "bottom center" }}
      className={`pointer-events-none relative inline-flex select-none items-center ${
        size === "md"
          ? "rounded-xl border border-[#1F150F]/14 bg-[var(--bg-primary)]/92 px-2 py-1 shadow-[0_8px_20px_rgba(29,22,18,0.12)]"
          : ""
      } ${className}`}
      aria-hidden="true"
    >
      {/* Absolute-positioned trailing dust sparks so width never shifts during frames */}
      <span
        ref={leftDustRef}
        className="pointer-events-none absolute right-full bottom-1 mr-1.5 whitespace-nowrap font-mono text-[9px] leading-none text-[var(--accent)] opacity-0"
      />

      <pre
        ref={preRef}
        className={`m-0 whitespace-pre font-mono font-bold text-[var(--text-primary)] ${
          size === "sm"
            ? "w-[10ch] text-[7.5px] leading-[1.02] tracking-[-0.02em]"
            : "w-[13ch] text-[10px] leading-[1.06] tracking-[-0.02em]"
        }`}
      >
        {initialArt}
      </pre>

      <span
        ref={rightDustRef}
        className="pointer-events-none absolute left-full bottom-1 ml-1.5 whitespace-nowrap font-mono text-[9px] leading-none text-[var(--accent)] opacity-0"
      />
    </div>
  );
}
