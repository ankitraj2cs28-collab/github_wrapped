"use client";

import React, { useEffect, useRef, useState } from "react";
import { PersonaMode } from "@/types/wrapped";

interface AvatarAsciiCanvasProps {
  avatarUrl: string;
  fallbackUrl: string | null;
  persona: PersonaMode;
  username: string;
}

interface DotCell {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  darkness: number;
}

export function AvatarAsciiCanvas({
  avatarUrl,
  fallbackUrl,
  persona,
  username,
}: AvatarAsciiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });
  const wakeCanvasRef = useRef<(() => void) | null>(null);

  // Default to crisp Halftone Ink print; user can switch to Original Photo anytime
  const [halftoneMode, setHalftoneMode] = useState(true);
  const halftoneBlendRef = useRef(1);
  const [isReady, setIsReady] = useState(false);

  const personaRef = useRef<PersonaMode>(persona);
  useEffect(() => {
    personaRef.current = persona;
  }, [persona]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grid = 72; // 72x72 high-definition halftone ink screen
    const logicalSize = 408;
    const step = logicalSize / grid;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalSize * dpr;
    canvas.height = logicalSize * dpr;
    canvas.style.width = "100%";
    canvas.style.maxWidth = `${logicalSize}px`;
    canvas.style.aspectRatio = "1 / 1";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let cancelled = false;
    let rafId = 0;
    let dots: DotCell[] = [];
    let drawScheduled = false;

    const drawFrame = () => {
      drawScheduled = false;
      const target = halftoneMode ? 1 : 0;
      halftoneBlendRef.current += (target - halftoneBlendRef.current) * 0.16;
      if (Math.abs(target - halftoneBlendRef.current) <= 0.004) {
        halftoneBlendRef.current = target;
      }
      const ht = halftoneBlendRef.current;

      ctx.clearRect(0, 0, logicalSize, logicalSize);

      const loadedImg = loadedImgRef.current;
      const isGirl = personaRef.current === "girl";

      // Warm paper stock backdrop under halftone ink
      ctx.fillStyle = isGirl ? "#FAF4F0" : "#F6F0E7";
      ctx.beginPath();
      ctx.roundRect(0, 0, logicalSize, logicalSize, 18);
      ctx.fill();

      // Original crisp portrait when ht < 0.98
      if (loadedImg && ht < 0.98) {
        const minSide = Math.min(
          loadedImg.naturalWidth || 1,
          loadedImg.naturalHeight || 1
        );
        const sx = ((loadedImg.naturalWidth || minSide) - minSide) / 2;
        const sy = ((loadedImg.naturalHeight || minSide) - minSide) / 2;

        ctx.save();
        ctx.globalAlpha = 1 - ht;
        ctx.beginPath();
        ctx.roundRect(0, 0, logicalSize, logicalSize, 18);
        ctx.clip();
        ctx.drawImage(
          loadedImg,
          sx,
          sy,
          minSide,
          minSide,
          0,
          0,
          logicalSize,
          logicalSize
        );
        ctx.restore();
      }

      // Clean halftone ink screen when ht > 0.02 (gentle spring dispersion under cursor)
      let needsMotion = false;
      if (dots.length > 0 && ht > 0.02) {
        const maxRadius = step * 0.52;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, 0, logicalSize, logicalSize, 18);
        ctx.clip();
        ctx.fillStyle = isGirl ? "#5E2A26" : "#1F150F";

        const pActive = pointerRef.current.active && ht > 0.5;
        const px = pointerRef.current.x;
        const py = pointerRef.current.y;

        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          d.vx += (d.homeX - d.x) * 0.16;
          d.vy += (d.homeY - d.y) * 0.16;

          if (pActive) {
            const dx = d.x - px;
            const dy = d.y - py;
            const dist = Math.hypot(dx, dy);
            const radius = 44;
            if (dist < radius && dist > 0.1) {
              const force = ((radius - dist) / radius) * 1.25;
              d.vx += (dx / dist) * force;
              d.vy += (dy / dist) * force;
            }
          }

          d.vx *= 0.78;
          d.vy *= 0.78;
          d.x += d.vx;
          d.y += d.vy;

          if (
            Math.abs(d.homeX - d.x) > 0.08 ||
            Math.abs(d.homeY - d.y) > 0.08 ||
            Math.abs(d.vx) > 0.04 ||
            Math.abs(d.vy) > 0.04
          ) {
            needsMotion = true;
          }

          const r = maxRadius * Math.pow(d.darkness, 0.72) * ht;
          if (r < 0.3) continue;

          ctx.beginPath();
          ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if ((Math.abs(target - ht) > 0.004 || needsMotion || pointerRef.current.active) && !drawScheduled) {
        drawScheduled = true;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const scheduleDraw = () => {
      if (!drawScheduled && !cancelled) {
        drawScheduled = true;
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    wakeCanvasRef.current = scheduleDraw;

    const buildDotsFromImage = (img: HTMLImageElement) => {
      const off = document.createElement("canvas");
      off.width = grid;
      off.height = grid;
      const offCtx = off.getContext("2d");
      if (!offCtx) return;

      const minSide = Math.min(img.naturalWidth || 1, img.naturalHeight || 1);
      const sx = ((img.naturalWidth || minSide) - minSide) / 2;
      const sy = ((img.naturalHeight || minSide) - minSide) / 2;
      offCtx.drawImage(img, sx, sy, minSide, minSide, 0, 0, grid, grid);

      const imgData = offCtx.getImageData(0, 0, grid, grid).data;
      const nextDots: DotCell[] = [];

      // Normalize contrast across the portrait so dark/mid tones carve crisp ink detail
      let minLum = 1;
      let maxLum = 0;
      const lums = new Float32Array(grid * grid);

      for (let i = 0; i < grid * grid; i++) {
        const idx = i * 4;
        const pr = imgData[idx] / 255;
        const pg = imgData[idx + 1] / 255;
        const pb = imgData[idx + 2] / 255;
        const pa = imgData[idx + 3] / 255;
        const lum = (0.299 * pr + 0.587 * pg + 0.114 * pb) * pa + (1 - pa);
        lums[i] = lum;
        if (lum < minLum) minLum = lum;
        if (lum > maxLum) maxLum = lum;
      }

      const lumSpan = Math.max(0.28, maxLum - minLum);

      for (let r = 0; r < grid; r++) {
        for (let c = 0; c < grid; c++) {
          const lum = lums[r * grid + c];
          const stretched = Math.max(0, Math.min(1, (lum - minLum) / lumSpan));
          const darkness = 1 - stretched;

          if (darkness < 0.06) continue;

          // Subtle newsprint staggered dot pitch on odd rows
          const staggerX = r % 2 === 1 ? step * 0.18 : 0;

          const homeX = c * step + step / 2 + staggerX;
          const homeY = r * step + step / 2;

          nextDots.push({
            homeX,
            homeY,
            x: homeX,
            y: homeY,
            vx: 0,
            vy: 0,
            darkness,
          });
        }
      }

      dots = nextDots;
      loadedImgRef.current = img;
      setIsReady(true);
      scheduleDraw();
    };

    const loadSrc = (src: string, allowFallback: boolean) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!cancelled) buildDotsFromImage(img);
      };
      img.onerror = () => {
        if (!cancelled && allowFallback && fallbackUrl) {
          loadSrc(fallbackUrl, false);
        }
      };
      img.src = src;
    };

    const primarySrc = avatarUrl
      ? `/api/avatar?url=${encodeURIComponent(avatarUrl)}`
      : fallbackUrl || "";

    if (primarySrc) {
      loadSrc(primarySrc, Boolean(fallbackUrl));
    } else if (loadedImgRef.current) {
      scheduleDraw();
    }

    scheduleDraw();
    return () => {
      cancelled = true;
      wakeCanvasRef.current = null;
      cancelAnimationFrame(rafId);
    };
  }, [avatarUrl, fallbackUrl, halftoneMode]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scaleX = canvas.width / dpr / rect.width;
    const scaleY = canvas.height / dpr / rect.height;
    pointerRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      active: true,
    };
    wakeCanvasRef.current?.();
  };

  const handleCanvasPointerLeave = () => {
    pointerRef.current.active = false;
    wakeCanvasRef.current?.();
  };

  return (
    <div className="mx-auto flex w-full max-w-[408px] flex-col items-center">
      <div className="relative w-full overflow-hidden rounded-2xl border hairline-border bg-[var(--bg-elevated)]/45">
        <canvas
          ref={canvasRef}
          onClick={() => setHalftoneMode((m) => !m)}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          aria-label={`Portrait of @${username}`}
          className={`mx-auto block cursor-pointer transition-opacity duration-500 ${
            isReady ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      <div className="mt-4 flex w-full items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>@{username}</span>
        <div className="inline-flex rounded-full border hairline-border bg-[var(--bg-primary)] p-0.5">
          <button
            type="button"
            onClick={() => setHalftoneMode(true)}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition-colors ${
              halftoneMode
                ? "bg-[#1F150F] text-[#FAF7F2]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Halftone Ink
          </button>
          <button
            type="button"
            onClick={() => setHalftoneMode(false)}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition-colors ${
              !halftoneMode
                ? "bg-[#1F150F] text-[#FAF7F2]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Photo
          </button>
        </div>
      </div>
    </div>
  );
}
