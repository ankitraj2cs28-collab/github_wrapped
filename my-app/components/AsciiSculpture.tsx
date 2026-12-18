"use client";

import React, { useEffect, useRef } from "react";
import { PersonaMode } from "@/types/wrapped";

interface AsciiSculptureProps {
  persona: PersonaMode;
  typingPulse: number;
}

// 38-column balanced Octocat + constellation sculpture
const BASE_GRID = [
  "        .:.              .:.          ",
  "       :###:..        ..:###:         ",
  "       *@@@@@@@#*++*#@@@@@@@*         ",
  "      :@@@@@@@@@@@@@@@@@@@@@@:        ",
  "      *@@@@@*..*@@@@*..*@@@@@*        ",
  "      @@@@@@:  :@@@@:  :@@@@@@        ",
  "      *@@@@@*..*@@@@*..*@@@@@*        ",
  "       *@@@@@@@@@@@@@@@@@@@@*         ",
  "        :+@@@@@@@@@@@@@@@@+:          ",
  "      ..::*@@@@@@@@@@@@@@*::..        ",
  "    .+@@#:.+@@@@@@@@@@@@+.:#@@+.      ",
  "    *@*:    :@@@@@@@@@@:    :*@*      ",
  "    .:       *@@@@@@@@*       :.      ",
  "             :@@@**@@@:               ",
  "             .+++..+++.               ",
];

interface Particle {
  col: number;
  row: number;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  weight: number;
  phase: number;
}

const CHARS_BOY = [" ", "·", ":", "+", "*", "#", "@"];
const CHARS_GIRL = [" ", "·", "∘", "✧", "*", "◈", "✦"];

export function AsciiSculpture({ persona, typingPulse }: AsciiSculptureProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });
  const pulseEnergyRef = useRef(0);
  const lastPulseRef = useRef(typingPulse);
  const personaRef = useRef<PersonaMode>(persona);

  useEffect(() => {
    personaRef.current = persona;
  }, [persona]);

  useEffect(() => {
    if (typingPulse !== lastPulseRef.current) {
      lastPulseRef.current = typingPulse;
      pulseEnergyRef.current = 1;
    }
  }, [typingPulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cols = BASE_GRID[0].length;
    const rows = BASE_GRID.length;
    const cellW = 7.4;
    const cellH = 11.4;
    const padX = 18;
    const padY = 14;
    const logicalW = cols * cellW + padX * 2;
    const logicalH = rows * cellH + padY * 2;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    canvas.style.width = `${logicalW}px`;
    canvas.style.height = `${logicalH}px`;
    ctx.scale(dpr, dpr);

    // Build particles for every non-space cell
    const particles: Particle[] = [];
    for (let r = 0; r < rows; r++) {
      const line = BASE_GRID[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c];
        if (ch === " ") continue;
        let weight = 3;
        if (ch === "." || ch === ":") weight = 2;
        else if (ch === "+" || ch === "=") weight = 3;
        else if (ch === "*") weight = 4;
        else if (ch === "#") weight = 5;
        else if (ch === "@") weight = 6;

        const homeX = padX + c * cellW + cellW / 2;
        const homeY = padY + r * cellH + cellH / 2;
        particles.push({
          col: c,
          row: r,
          homeX,
          homeY,
          x: homeX,
          y: homeY,
          vx: 0,
          vy: 0,
          weight,
          phase: c * 0.27 + r * 0.41,
        });
      }
    }

    const centerX = logicalW / 2;
    const centerY = logicalH / 2;
    let rafId = 0;

    const tick = (timeMs: number) => {
      const t = timeMs * 0.0024;
      pulseEnergyRef.current *= 0.91;
      const energy = pulseEnergyRef.current;
      const isGirl = personaRef.current === "girl";
      const chars = isGirl ? CHARS_GIRL : CHARS_BOY;

      ctx.clearRect(0, 0, logicalW, logicalH);
      ctx.font = `500 10.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Elastic spring back to home position
        const dxHome = p.homeX - p.x;
        const dyHome = p.homeY - p.y;
        p.vx += dxHome * 0.14;
        p.vy += dyHome * 0.14;

        // Magnetic pointer dispersion (ink particles scatter & snap back)
        if (pointerRef.current.active) {
          const dx = p.x - pointerRef.current.x;
          const dy = p.y - pointerRef.current.y;
          const dist = Math.hypot(dx, dy);
          const radius = 56;
          if (dist < radius && dist > 0.1) {
            const force = ((radius - dist) / radius) * 3.4;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        // Keystroke radial shockwave impulse
        if (energy > 0.35) {
          const cx = p.homeX - centerX;
          const cy = p.homeY - centerY;
          const cDist = Math.hypot(cx, cy) || 1;
          const wave = Math.sin(cDist * 0.11 - (1 - energy) * 9);
          if (wave > 0.65) {
            p.vx += (cx / cDist) * energy * 0.55;
            p.vy += (cy / cDist) * energy * 0.55;
          }
        }

        // Damping
        p.vx *= 0.78;
        p.vy *= 0.78;
        p.x += p.vx;
        p.y += p.vy;

        // Character shimmer
        const shimmer = Math.sin(t + p.phase);
        const shift = shimmer > 0.7 ? -1 : shimmer < -0.75 ? 1 : 0;
        const charIdx = Math.max(
          1,
          Math.min(chars.length - 1, p.weight + shift)
        );

        // Warm 3-tone espresso / rosewood color gradient by weight + energy
        const velocityBoost = Math.min(1, Math.hypot(p.vx, p.vy) * 0.16);
        const alpha = Math.min(
          1,
          0.38 + (p.weight / 6) * 0.55 + energy * 0.25 + velocityBoost * 0.3
        );

        if (isGirl) {
          ctx.fillStyle =
            p.weight >= 5
              ? `rgba(150, 82, 72, ${alpha})`
              : `rgba(184, 124, 106, ${alpha})`;
        } else {
          ctx.fillStyle =
            p.weight >= 5
              ? `rgba(74, 45, 24, ${alpha})`
              : `rgba(148, 96, 56, ${alpha})`;
        }

        ctx.fillText(chars[charIdx], p.x, p.y);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  return (
    <div className="inline-block max-w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="block max-w-full cursor-crosshair touch-none"
        aria-hidden="true"
      />
    </div>
  );
}
