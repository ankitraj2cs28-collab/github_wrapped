"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import gsap from "gsap";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  GitFork,
  Star,
} from "lucide-react";
import { DEFAULT_MEDIA_MANIFEST } from "@/config/mediaManifest";
import { buildDemoProfile, parseGitHubUsername } from "@/lib/github";
import {
  ContributionDay,
  PersonaMediaConfig,
  PersonaMode,
  WrappedProfile,
} from "@/types/wrapped";
import { EntryGate } from "./EntryGate";
import { EditorialArtwork } from "./EditorialArtwork";
import { AvatarAsciiCanvas } from "./AvatarAsciiCanvas";
import { DancingKittySprite, KittyPhysicsSnapshot } from "./DancingKittySprite";
import { ExportCard } from "./ExportCard";
import { BrandLogo } from "./BrandLogo";
import { runSlideChoreography } from "@/lib/motion";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

interface ChapterNode {
  index: number;
  roman: string;
  name: string;
  xPct: number;
  yPct: number;
}

const CHAPTER_NODES: ChapterNode[] = [
  { index: 0, roman: "I", name: "Profile", xPct: 15.5, yPct: 60 },
  { index: 1, roman: "II", name: "Activity", xPct: 33.5, yPct: 28 },
  { index: 2, roman: "III", name: "Projects", xPct: 51.5, yPct: 60 },
  { index: 3, roman: "IV", name: "Stack", xPct: 69.5, yPct: 28 },
  { index: 4, roman: "V", name: "Summary", xPct: 87.5, yPct: 60 },
];

function buildPixelRibbonPath(
  nodes: ChapterNode[],
  w: number,
  h: number,
  t: number,
  kittyXNorm = -1,
  kittyDip = 0
): string {
  const pts = nodes.map((n, idx) => {
    const bx = (n.xPct / 100) * w;
    const by = (n.yPct / 100) * h;
    const wave = Math.sin(t + idx * 1.15) * 4;
    const weightDip =
      kittyXNorm >= 0
        ? Math.exp(-Math.pow((n.xPct / 100 - kittyXNorm) / 0.14, 2)) * kittyDip
        : 0;
    return {
      x: bx,
      y: by + wave + weightDip,
    };
  });

  const first = pts[0];
  let d = `M -40 ${(first.y + 12).toFixed(1)} C ${(first.x * 0.4).toFixed(
    1
  )} ${(first.y + 12).toFixed(1)}, ${(first.x * 0.55).toFixed(
    1
  )} ${first.y.toFixed(1)}, ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const spanX = p1.x - p0.x;
    const midNorm = ((p0.x + p1.x) * 0.5) / (w || 1);
    const midWeightDip =
      kittyXNorm >= 0
        ? Math.exp(-Math.pow((midNorm - kittyXNorm) / 0.12, 2)) * kittyDip * 1.25
        : 0;
    const cp1x = p0.x + spanX * 0.5;
    const cp1y = p0.y + midWeightDip;
    const cp2x = p1.x - spanX * 0.5;
    const cp2y = p1.y + midWeightDip;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const last = pts[pts.length - 1];
  d += ` C ${(last.x + (w - last.x) * 0.45).toFixed(1)} ${last.y.toFixed(
    1
  )}, ${(last.x + (w - last.x) * 0.65).toFixed(1)} ${(last.y - 12).toFixed(
    1
  )}, ${(w + 40).toFixed(1)} ${(last.y - 12).toFixed(1)}`;

  return d;
}

function findPathLengthAtX(path: SVGPathElement, targetX: number): number {
  const total = path.getTotalLength();
  let lo = 0;
  let hi = total;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).x < targetX) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function WrappedExperience() {
  const [hasEntered, setHasEntered] = useState(false);
  const [persona, setPersona] = useState<PersonaMode>("boy");
  const [profile, setProfile] = useState<WrappedProfile>(() =>
    buildDemoProfile("ankit-archive", "boy")
  );
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const [mediaConfig] = useState<PersonaMediaConfig>(DEFAULT_MEDIA_MANIFEST);
  const [openChapter, setOpenChapter] = useState<number | null>(null);
  const [activeRibbonNode, setActiveRibbonNode] = useState<number>(0);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);
  const [cadenceView, setCadenceView] = useState<"output" | "leaderboard">(
    "output"
  );
  const [activeRepoIdx, setActiveRepoIdx] = useState(0);
  const [ribbonSize, setRibbonSize] = useState({ w: 1440, h: 640 });
  const searchParams = useSearchParams();
  const bootedFromQueryRef = useRef(false);

  const ribbonStageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cardFrameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fullOverlayRef = useRef<HTMLDivElement | null>(null);
  const overlayContentRef = useRef<HTMLDivElement | null>(null);
  const overlayCoverRef = useRef<HTMLDivElement | null>(null);
  const morphRectRef = useRef<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeSlideRef = useRef<number | null>(null);

  const ribbonBandRef = useRef<SVGPathElement | null>(null);
  const ribbonEdgeRef = useRef<SVGPathElement | null>(null);
  const ribbonTextPathRef = useRef<SVGTextPathElement | null>(null);
  const kittyWalkerRef = useRef<HTMLDivElement | null>(null);
  const kittyPhysRef = useRef<
    KittyPhysicsSnapshot & {
      targetNode: number | null;
      openOnSettle: boolean;
      impactVel: number;
      ribbonDip: number;
      ribbonDipVel: number;
      lastActiveNode: number;
    }
  >({
    x: 4.5,
    v: 0,
    facingLeft: false,
    impactScale: 1,
    distance: 0,
    settledTicks: 0,
    leanAngle: 0,
    targetNode: null,
    openOnSettle: false,
    impactVel: 0,
    ribbonDip: 0,
    ribbonDipVel: 0,
    lastActiveNode: 0,
  });
  const openChapterRef = useRef<number | null>(null);
  const expandChapterWindowRef = useRef<((idx: number) => void) | null>(null);
  const postCloseLaunchTimeoutRef = useRef<number | null>(null);

  const transitionLockRef = useRef(false);
  const wheelLockRef = useRef(0);
  const lastWheelTimeRef = useRef(0);
  const lastWheelAbsRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const storyCurtainRef = useRef<HTMLDivElement | null>(null);
  const overviewHeroRef = useRef<HTMLDivElement | null>(null);
  const leaderboardPanelRef = useRef<HTMLDivElement | null>(null);
  const repoSpotlightRef = useRef<HTMLDivElement | null>(null);
  const prevRepoIdxRef = useRef<number>(0);
  const prevCadenceViewRef = useRef<"output" | "leaderboard">("output");

  const currentSlots = mediaConfig[persona];
  const heroSlot = currentSlots[0];
  const velocitySlot = currentSlots[1];
  const tracklistSlot = currentSlots[2];
  const moodSlotA = currentSlots[3];
  const moodSlotB = currentSlots[4];

  const heatmapWeeks = useMemo(() => {
    const days = profile.contributionDays || [];
    const weeks: ContributionDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }
    return weeks;
  }, [profile.contributionDays]);

  useEffect(() => {
    document.documentElement.setAttribute("data-persona", persona);
  }, [persona]);

  // Measure ribbon stage 1:1
  useEffect(() => {
    if (!hasEntered || !ribbonStageRef.current) return;
    const el = ribbonStageRef.current;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setRibbonSize({
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasEntered]);

  // Keep openChapterRef synchronized for the 60fps ribbon physics loop
  useEffect(() => {
    openChapterRef.current = openChapter;
  }, [openChapter]);

  // Initial entry choreography
  useEffect(() => {
    if (!hasEntered) return;

    kittyPhysRef.current = {
      x: 4.5,
      v: 0,
      facingLeft: false,
      impactScale: 1,
      distance: 0,
      settledTicks: 0,
      leanAngle: 0,
      targetNode: null,
      openOnSettle: false,
      impactVel: 0,
      ribbonDip: 0,
      ribbonDipVel: 0,
      lastActiveNode: 0,
    };

    if (storyCurtainRef.current) {
      gsap.fromTo(
        storyCurtainRef.current,
        { clipPath: "inset(0% 0% 0% 0%)" },
        {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.78,
          ease: "power4.inOut",
        }
      );
    }

    gsap.fromTo(
      ".map-node-inner",
      { y: 14, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.72,
        stagger: 0.08,
        delay: 0.22,
        ease: "power3.out",
      }
    );

    return () => {
      if (postCloseLaunchTimeoutRef.current) {
        window.clearTimeout(postCloseLaunchTimeoutRef.current);
      }
    };
  }, [hasEntered]);

  // 60fps Silk Ribbon Physics + Force-Driven ASCII Kitty Simulation
  useEffect(() => {
    if (!hasEntered) return;

    let rafId = 0;
    let lastTimeMs = performance.now();

    const animateRibbonAndKitty = (timeMs: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (timeMs - lastTimeMs) / 1000));
      lastTimeMs = timeMs;
      const t = timeMs * 0.0014;

      const phys = kittyPhysRef.current;

      // Step kitty forces when on the Ribbon Stage
      if (openChapterRef.current === null && window.innerWidth >= 768) {
        const prevX = phys.x;

        if (phys.targetNode !== null) {
          const target = CHAPTER_NODES[phys.targetNode];
          const err = target.xPct - phys.x;
          // Expressive readable sprint: fast enough to feel lively, paced so you actually see every paw stride
          const passingBrake = err * phys.v < 0 ? -phys.v * 7.0 : 0;
          const springAcc = err * 16 - phys.v * 5.8 + passingBrake;
          phys.v = Math.max(-28, Math.min(28, phys.v + springAcc * dt));
          phys.x += phys.v * dt;

          // Highlight cards continuously as the cat sprints past intermediate nodes
          let nearest = CHAPTER_NODES[0];
          let nDist = Math.abs(CHAPTER_NODES[0].xPct - phys.x);
          for (let i = 1; i < CHAPTER_NODES.length; i++) {
            const d = Math.abs(CHAPTER_NODES[i].xPct - phys.x);
            if (d < nDist) {
              nDist = d;
              nearest = CHAPTER_NODES[i];
            }
          }
          if (nearest.index !== phys.lastActiveNode) {
            phys.lastActiveNode = nearest.index;
            setActiveRibbonNode(nearest.index);
          }

          if (Math.abs(err) < 1.3 && Math.abs(phys.v) < 3.4) {
            if (phys.settledTicks === 0) {
              phys.impactVel -= 3.6;
              phys.ribbonDipVel += 48;
              const landingFrame = cardFrameRefs.current[phys.targetNode];
              if (landingFrame) {
                gsap.fromTo(
                  landingFrame,
                  { scale: 1 },
                  {
                    scale: 0.96,
                    duration: 0.14,
                    yoyo: true,
                    repeat: 1,
                    ease: "power2.out",
                  }
                );
              }
            }
            phys.settledTicks += 1;
            // ~320ms landing dance beat on top of the card before the card expands open
            if (phys.settledTicks >= 20) {
              const arrivedIdx = phys.targetNode;
              phys.targetNode = null;
              phys.v = 0;
              phys.x = target.xPct;
              phys.settledTicks = 0;
              if (phys.openOnSettle && !transitionLockRef.current) {
                phys.openOnSettle = false;
                transitionLockRef.current = true;
                expandChapterWindowRef.current?.(arrivedIdx);
              }
            }
          } else {
            phys.settledTicks = 0;
          }
        } else {
          // Hold peacefully at the ribbon start point before Card I until the user scrolls or clicks
          const isRestingAtStart =
            phys.x < CHAPTER_NODES[0].xPct - 4.5 &&
            !phys.openOnSettle &&
            Math.abs(phys.v) < 1;

          if (isRestingAtStart) {
            phys.v = 0;
          } else {
            // Free force coasting + checkpoint capture wells across the ribbon
            let nearest = CHAPTER_NODES[0];
            let minDist = Math.abs(CHAPTER_NODES[0].xPct - phys.x);
            for (let i = 1; i < CHAPTER_NODES.length; i++) {
              const d = Math.abs(CHAPTER_NODES[i].xPct - phys.x);
              if (d < minDist) {
                minDist = d;
                nearest = CHAPTER_NODES[i];
              }
            }

            if (nearest.index !== phys.lastActiveNode) {
              phys.lastActiveNode = nearest.index;
              setActiveRibbonNode(nearest.index);
            }

            let slopeAcc = 0;
            if (ribbonBandRef.current) {
              const curPx = (phys.x / 100) * ribbonSize.w;
              const len = findPathLengthAtX(ribbonBandRef.current, curPx);
              const totalLen = ribbonBandRef.current.getTotalLength();
              const p0 = ribbonBandRef.current.getPointAtLength(len);
              const p1 = ribbonBandRef.current.getPointAtLength(
                Math.min(totalLen, len + 10)
              );
              const dyDx = (p1.y - p0.y) / Math.max(1, p1.x - p0.x);
              slopeAcc = Math.max(-14, Math.min(14, dyDx * 22));
            }

            const inWell = minDist < 9.5 && Math.abs(phys.v) < 18;
            const wellAcc = inWell ? (nearest.xPct - phys.x) * 24 : 0;

            phys.v += (slopeAcc + wellAcc) * dt;
            const damping = inWell ? 5.6 : 3.0;
            phys.v *= Math.exp(-damping * dt);
            phys.x += phys.v * dt;

            if (phys.x < 3) {
              phys.x = 3;
              phys.v = Math.abs(phys.v) * 0.35;
            } else if (phys.x > 95) {
              phys.x = 95;
              phys.v = -Math.abs(phys.v) * 0.35;
            }

            if (phys.openOnSettle && minDist < 1.5 && Math.abs(phys.v) < 3.6) {
              if (phys.settledTicks === 0) {
                phys.impactVel -= 2.9;
                phys.ribbonDipVel += 40;
              }
              phys.settledTicks += 1;
              if (phys.settledTicks >= 6 && !transitionLockRef.current) {
                phys.settledTicks = 0;
                phys.v = 0;
                phys.x = nearest.xPct;
                phys.openOnSettle = false;
                transitionLockRef.current = true;
                expandChapterWindowRef.current?.(nearest.index);
              }
            } else if (Math.abs(phys.v) > 3.6) {
              phys.settledTicks = 0;
            }
          }
        }

        const dx = phys.x - prevX;
        phys.distance += Math.abs(dx) * 1.15;
        if (Math.abs(phys.v) > 1.3) {
          phys.facingLeft = phys.v < 0;
        }
      }

      // Vertical squash-stretch & silk ribbon weight-deflection springs
      phys.impactVel +=
        ((1 - phys.impactScale) * 240 - phys.impactVel * 14) * dt;
      phys.impactScale += phys.impactVel * dt;

      const strideWeight = Math.min(4.5, Math.abs(phys.v) * 0.14);
      phys.ribbonDipVel +=
        ((strideWeight - phys.ribbonDip) * 165 - phys.ribbonDipVel * 11.5) * dt;
      phys.ribbonDip += phys.ribbonDipVel * dt;

      const d = buildPixelRibbonPath(
        CHAPTER_NODES,
        ribbonSize.w,
        ribbonSize.h,
        t,
        phys.x / 100,
        Math.max(-2, Math.min(18, phys.ribbonDip))
      );

      ribbonBandRef.current?.setAttribute("d", d);
      ribbonEdgeRef.current?.setAttribute("d", d);

      if (ribbonTextPathRef.current) {
        const offset = ((timeMs * 0.0022) % 35) - 35;
        ribbonTextPathRef.current.setAttribute(
          "startOffset",
          `${offset.toFixed(2)}%`
        );
      }

      // Lock the ASCII cat cleanly onto the ribbon spline with smoothed lean pitch and zero jitter
      if (ribbonBandRef.current && kittyWalkerRef.current) {
        const targetPx = (phys.x / 100) * ribbonSize.w;
        const len = findPathLengthAtX(ribbonBandRef.current, targetPx);
        const pt = ribbonBandRef.current.getPointAtLength(len);
        const total = ribbonBandRef.current.getTotalLength();
        const ptPrev = ribbonBandRef.current.getPointAtLength(
          Math.max(0, len - 14)
        );
        const ptNext = ribbonBandRef.current.getPointAtLength(
          Math.min(total, len + 14)
        );
        const slopeDeg =
          (Math.atan2(ptNext.y - ptPrev.y, ptNext.x - ptPrev.x) * 180) /
          Math.PI;
        const speedLeanDeg = Math.max(-7, Math.min(7, phys.v * 0.16));
        const targetAngle = Math.max(
          -8,
          Math.min(8, slopeDeg * 0.25 + speedLeanDeg)
        );
        phys.leanAngle += (targetAngle - phys.leanAngle) * 0.14;

        const runningHop =
          Math.abs(phys.v) > 3
            ? -Math.abs(Math.sin(phys.distance * 0.72)) * 3
            : 0;

        kittyWalkerRef.current.style.transform = `translate3d(${pt.x.toFixed(
          2
        )}px, ${(pt.y - 12 + runningHop).toFixed(
          2
        )}px, 0) translate(-50%, -100%) rotate(${phys.leanAngle.toFixed(
          2
        )}deg)`;
      }

      rafId = requestAnimationFrame(animateRibbonAndKitty);
    };

    rafId = requestAnimationFrame(animateRibbonAndKitty);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, ribbonSize]);

  // Trigger flash-free card-to-viewport morph right when openChapter mounts
  const expandChapterWindow = useCallback((idx: number) => {
    const frameEl = cardFrameRefs.current[idx];
    if (frameEl) {
      const r = frameEl.getBoundingClientRect();
      morphRectRef.current = {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      };
    } else {
      morphRectRef.current = null;
    }

    activeSlideRef.current = idx;
    setActiveRibbonNode(idx);
    setOpenChapter(idx);
  }, []);

  // Run BEFORE browser paint so the overlay starts pixel-locked to the small card with ZERO flash
  useLayoutEffect(() => {
    if (openChapter === null) return;

    const overlay = fullOverlayRef.current;
    const contentWrap = overlayContentRef.current;
    const coverEl = overlayCoverRef.current;
    if (!overlay) {
      transitionLockRef.current = false;
      return;
    }

    slideRefs.current.forEach((s, sIdx) => {
      if (!s) return;
      if (sIdx === openChapter) {
        gsap.set(s, { autoAlpha: 1, xPercent: 0, zIndex: 20 });
      } else {
        gsap.set(s, {
          autoAlpha: 0,
          xPercent: sIdx > openChapter ? 100 : -100,
          zIndex: 1,
        });
      }
    });

    const originCard = cardRefs.current[openChapter];
    if (originCard && window.innerWidth >= 768) {
      gsap.set(originCard, { autoAlpha: 0 });
    }

    const rect =
      morphRectRef.current ??
      cardFrameRefs.current[openChapter]?.getBoundingClientRect() ??
      null;
    morphRectRef.current = null;

    gsap.killTweensOf([overlay, contentWrap, coverEl]);

    if (rect && rect.width > 0 && window.innerWidth >= 768) {
      gsap.set(overlay, {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        borderRadius: "16px",
        boxShadow: "0 24px 60px rgba(29,22,18,0.22)",
        autoAlpha: 1,
      });
      if (coverEl) gsap.set(coverEl, { autoAlpha: 1, scale: 1 });
      if (contentWrap) gsap.set(contentWrap, { autoAlpha: 0, scale: 0.975 });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(overlay, {
            left: 0,
            top: 56,
            width: "100%",
            height: "calc(100dvh - 3.5rem)",
            borderRadius: "0px",
            boxShadow: "none",
          });
          transitionLockRef.current = false;
        },
      });

      tl.to(
        overlay,
        {
          left: 0,
          top: 56,
          width: window.innerWidth,
          height: window.innerHeight - 56,
          borderRadius: "0px",
          boxShadow: "0 0 0 rgba(29,22,18,0)",
          duration: 0.78,
          ease: "power3.inOut",
        },
        0
      );

      if (coverEl) {
        tl.to(
          coverEl,
          {
            autoAlpha: 0,
            scale: 1.04,
            duration: 0.42,
            delay: 0.1,
            ease: "power2.inOut",
          },
          0
        );
      }

      if (contentWrap) {
        tl.to(
          contentWrap,
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.5,
            delay: 0.22,
            ease: "power3.out",
          },
          0
        );
      }
    } else {
      gsap.set(overlay, {
        left: 0,
        top: 56,
        width: "100%",
        height: "calc(100dvh - 3.5rem)",
        borderRadius: "0px",
        autoAlpha: 0,
      });
      if (coverEl) gsap.set(coverEl, { autoAlpha: 0 });
      if (contentWrap) gsap.set(contentWrap, { autoAlpha: 1, scale: 0.97 });

      const tl = gsap.timeline({
        onComplete: () => {
          transitionLockRef.current = false;
        },
      });
      tl.to(overlay, { autoAlpha: 1, duration: 0.36, ease: "power2.out" }, 0);
      if (contentWrap) {
        tl.to(
          contentWrap,
          { scale: 1, duration: 0.42, ease: "power3.out" },
          0
        );
      }
    }

  }, [openChapter]);

  // Animate Overview hero summary metrics when the story unseals or profile reloads
  useEffect(() => {
    if (!hasEntered) return;
    return runSlideChoreography(overviewHeroRef.current, { baseDelay: 0.35 });
  }, [hasEntered, profile.username]);

  // Animate whichever full-screen slide (01..05) just opened — reveals, rules, bars, and live counters
  useEffect(() => {
    if (openChapter === null) return;
    const slideEl = slideRefs.current[openChapter];
    if (!slideEl) return;

    let cleanup = () => { };
    const rafId = requestAnimationFrame(() => {
      cleanup = runSlideChoreography(slideEl, { baseDelay: 0.28 });
    });

    return () => {
      cancelAnimationFrame(rafId);
      cleanup();
    };
  }, [openChapter, profile.username]);

  // Animate Leaderboard bars & counters dynamically when toggled open inside Slide 02
  useEffect(() => {
    const prevView = prevCadenceViewRef.current;
    prevCadenceViewRef.current = cadenceView;
    if (openChapter !== 1 || cadenceView !== "leaderboard" || prevView === "leaderboard") {
      return;
    }
    const panel = leaderboardPanelRef.current;
    if (!panel) return;

    let cleanup = () => { };
    const rafId = requestAnimationFrame(() => {
      cleanup = runSlideChoreography(panel, { baseDelay: 0.04 });
    });
    return () => {
      cancelAnimationFrame(rafId);
      cleanup();
    };
  }, [openChapter, cadenceView, profile.username]);

  // Subtle spotlight refresh + count-up when switching tracks in Slide 03
  useEffect(() => {
    const prevIdx = prevRepoIdxRef.current;
    prevRepoIdxRef.current = activeRepoIdx;
    if (openChapter !== 2 || prevIdx === activeRepoIdx) return;
    const spotlight = repoSpotlightRef.current;
    if (!spotlight) return;
    return runSlideChoreography(spotlight, { baseDelay: 0.02 });
  }, [openChapter, activeRepoIdx, profile.username]);

  // Keep ref in sync so the 60fps physics loop can expand a chapter cleanly upon landing settle
  useEffect(() => {
    expandChapterWindowRef.current = expandChapterWindow;
  }, [expandChapterWindow]);

  // Animate Monthly Output bars filling upward & 365-Day Matrix cascading across Jan..Dec
  useEffect(() => {
    if (openChapter !== 1 || cadenceView !== "output") return;

    const rafId = requestAnimationFrame(() => {
      gsap.killTweensOf([".month-bar-fill", ".matrix-week-col"]);
      gsap.fromTo(
        ".month-bar-fill",
        { scaleY: 0, opacity: 0.35, transformOrigin: "bottom center" },
        {
          scaleY: 1,
          opacity: 1,
          duration: 0.72,
          stagger: 0.045,
          delay: 0.22,
          ease: "power3.out",
        }
      );
      gsap.fromTo(
        ".matrix-week-col",
        { opacity: 0.08, y: 6, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.44,
          stagger: 0.012,
          delay: 0.3,
          ease: "power2.out",
        }
      );
    });

    return () => {
      cancelAnimationFrame(rafId);
      gsap.killTweensOf([".month-bar-fill", ".matrix-week-col"]);
    };
  }, [openChapter, cadenceView, profile.username]);

  // Propel the ASCII Cat with balanced sprint force so travel across the ribbon is clearly visible
  const propelKittyToNode = useCallback(
    (targetIdx: number, launchBurst = 19) => {
      const targetNode = CHAPTER_NODES[targetIdx];
      if (!targetNode) return;

      setActiveRibbonNode(targetIdx);

      // Mobile view hides horizontal ribbon stage: expand straight away
      if (window.innerWidth < 768) {
        transitionLockRef.current = true;
        expandChapterWindow(targetIdx);
        return;
      }

      const phys = kittyPhysRef.current;
      const delta = targetNode.xPct - phys.x;
      const dir = delta >= 0 ? 1 : -1;

      phys.targetNode = targetIdx;
      phys.openOnSettle = true;

      // Impart controlled push-off speed so you watch every step along the wave
      if (Math.abs(delta) > 1.5) {
        phys.settledTicks = 0;
        phys.v = dir * Math.max(15, Math.min(26, launchBurst));
        phys.impactVel -= 2.1;
        phys.ribbonDipVel += 22;
      } else {
        phys.settledTicks = 12;
        phys.impactVel -= 2.8;
        phys.ribbonDipVel += 30;
      }
    },
    [expandChapterWindow]
  );

  // Shrink full-screen page gracefully down into its ribbon card, pause a beat under the kitty, then launch onward
  const closeAndContinueTo = useCallback(
    (nextIdx: number | null) => {
      if (transitionLockRef.current) return;
      transitionLockRef.current = true;

      if (postCloseLaunchTimeoutRef.current) {
        window.clearTimeout(postCloseLaunchTimeoutRef.current);
        postCloseLaunchTimeoutRef.current = null;
      }

      if (openChapter === null) {
        transitionLockRef.current = false;
        if (nextIdx !== null) propelKittyToNode(nextIdx);
        return;
      }

      const overlay = fullOverlayRef.current;
      const contentWrap = overlayContentRef.current;
      const coverEl = overlayCoverRef.current;
      const cardEl = cardRefs.current[openChapter];
      const frameEl = cardFrameRefs.current[openChapter];

      const finishClose = () => {
        if (cardEl) gsap.set(cardEl, { autoAlpha: 1 });
        if (frameEl) {
          gsap.fromTo(
            frameEl,
            { scale: 0.97 },
            { scale: 1, duration: 0.24, ease: "power2.out" }
          );
        }
        activeSlideRef.current = null;
        openChapterRef.current = null;
        wheelLockRef.current = Date.now();
        setOpenChapter(null);

        if (nextIdx !== null) {
          kittyPhysRef.current.impactVel -= 1.8;
          kittyPhysRef.current.ribbonDipVel += 24;
          // Hold a crisp 260ms beat on the ribbon so you clearly see the card finish going down before the cat takes off
          postCloseLaunchTimeoutRef.current = window.setTimeout(() => {
            postCloseLaunchTimeoutRef.current = null;
            transitionLockRef.current = false;
            propelKittyToNode(nextIdx, 20);
          }, 260);
        } else {
          transitionLockRef.current = false;
          kittyPhysRef.current.openOnSettle = false;
          kittyPhysRef.current.targetNode = null;
        }
      };

      if (overlay && frameEl && window.innerWidth >= 768) {
        const rect = frameEl.getBoundingClientRect();
        gsap.killTweensOf([overlay, contentWrap, coverEl]);
        gsap.set(overlay, {
          left: 0,
          top: 56,
          width: window.innerWidth,
          height: window.innerHeight - 56,
          borderRadius: "0px",
        });

        const tl = gsap.timeline({ onComplete: finishClose });

        if (contentWrap) {
          tl.to(
            contentWrap,
            {
              autoAlpha: 0,
              scale: 0.97,
              duration: 0.28,
              ease: "power2.in",
            },
            0
          );
        }

        if (coverEl) {
          tl.to(
            coverEl,
            {
              autoAlpha: 1,
              scale: 1,
              duration: 0.36,
              delay: 0.14,
              ease: "power2.out",
            },
            0
          );
        }

        tl.to(
          overlay,
          {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            borderRadius: "16px",
            boxShadow: "0 20px 50px rgba(29,22,18,0.18)",
            duration: 0.72,
            ease: "power3.inOut",
          },
          0
        );
      } else if (overlay) {
        gsap.to(overlay, {
          autoAlpha: 0,
          duration: 0.3,
          ease: "power2.out",
          onComplete: finishClose,
        });
      } else {
        finishClose();
      }
    },
    [openChapter, propelKittyToNode]
  );

  // Scroll Force, Keyboard & Touch Swipe: wheel pushes the ASCII cat across the ribbon with real inertia!
  useEffect(() => {
    if (!hasEntered) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openChapter !== null) {
        e.preventDefault();
        closeAndContinueTo(null);
      } else if (
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === "PageDown" ||
        e.key === " "
      ) {
        e.preventDefault();
        if (openChapter === null) {
          const phys = kittyPhysRef.current;
          const nextTarget =
            Math.abs(phys.x - CHAPTER_NODES[activeRibbonNode].xPct) < 3.5 &&
              phys.openOnSettle === false &&
              e.key !== " "
              ? Math.min(CHAPTER_NODES.length - 1, activeRibbonNode + 1)
              : activeRibbonNode;
          propelKittyToNode(nextTarget);
        } else if (openChapter < CHAPTER_NODES.length - 1) {
          closeAndContinueTo(openChapter + 1);
        }
      } else if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp" ||
        e.key === "PageUp"
      ) {
        e.preventDefault();
        if (openChapter === null) {
          propelKittyToNode(Math.max(0, activeRibbonNode - 1));
        } else if (openChapter === 0) {
          closeAndContinueTo(null);
        } else if (openChapter !== null) {
          closeAndContinueTo(openChapter - 1);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (window.innerWidth >= 768) {
        const allowInnerScroll = (e.target as HTMLElement | null)?.closest(
          "[data-allow-scroll='true']"
        ) as HTMLElement | null;

        if (allowInnerScroll) {
          const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
          const canScrollX =
            allowInnerScroll.scrollWidth > allowInnerScroll.clientWidth + 2;
          const canScrollY =
            allowInnerScroll.scrollHeight > allowInnerScroll.clientHeight + 2;

          if (isHorizontal && canScrollX) {
            return;
          }
          if (!isHorizontal && canScrollY) {
            const atTop = allowInnerScroll.scrollTop <= 2;
            const atBottom =
              allowInnerScroll.scrollTop + allowInnerScroll.clientHeight >=
              allowInnerScroll.scrollHeight - 2;
            if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
              return;
            }
          }
        }

        e.preventDefault();
      }

      if (transitionLockRef.current) return;

      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const absDelta = Math.abs(delta);
      const now = Date.now();
      const prevAbs = lastWheelAbsRef.current;
      const sincePrev = now - lastWheelTimeRef.current;
      lastWheelAbsRef.current = absDelta;
      lastWheelTimeRef.current = now;

      // Reject decaying trackpad inertia tail right after a fired step so a hard flick never skips or double-fires
      const isInertiaTail =
        now - wheelLockRef.current < 1600 &&
        sincePrev < 240 &&
        absDelta <= prevAbs * 1.15;

      // On the Ribbon Overview: lock target once running so hard scrolling NEVER passes or skips a card
      if (openChapter === null && window.innerWidth >= 768) {
        const phys = kittyPhysRef.current;
        if (phys.targetNode !== null) return;
        if (absDelta < 14 || isInertiaTail || now - wheelLockRef.current < 560) {
          return;
        }
        wheelLockRef.current = now;

        const burst = Math.min(26, Math.max(16, absDelta * 0.24));

        // From initial starting rest position (x=4.5), first forward scroll always catches Checkpoint I (index 0)
        if (phys.x < CHAPTER_NODES[0].xPct - 4 && delta > 0) {
          propelKittyToNode(0, burst);
          return;
        }

        const nextIdx =
          delta > 0
            ? Math.min(CHAPTER_NODES.length - 1, activeRibbonNode + 1)
            : Math.max(0, activeRibbonNode - 1);
        propelKittyToNode(nextIdx, burst);
        return;
      }

      // Inside a Full-Screen Chapter: wheel gesture closes -> runs cat to next/prev -> opens next card
      if (absDelta < 24 || isInertiaTail || now - wheelLockRef.current < 900) {
        return;
      }

      wheelLockRef.current = now;

      if (delta > 0) {
        if (openChapter === null) {
          propelKittyToNode(activeRibbonNode);
        } else if (openChapter < CHAPTER_NODES.length - 1) {
          closeAndContinueTo(openChapter + 1);
        }
      } else {
        if (openChapter === 0) {
          closeAndContinueTo(null);
        } else if (openChapter !== null) {
          closeAndContinueTo(openChapter - 1);
        }
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!touchStartRef.current) return;
      const dx = touchStartRef.current.x - e.changedTouches[0].clientX;
      const dy = touchStartRef.current.y - e.changedTouches[0].clientY;
      touchStartRef.current = null;

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
        if (dx > 0) {
          if (openChapter === null) {
            propelKittyToNode(
              Math.min(CHAPTER_NODES.length - 1, activeRibbonNode + 1)
            );
          } else if (openChapter < CHAPTER_NODES.length - 1) {
            closeAndContinueTo(openChapter + 1);
          }
        } else {
          if (openChapter === 0) {
            closeAndContinueTo(null);
          } else if (openChapter !== null) {
            closeAndContinueTo(openChapter - 1);
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [
    hasEntered,
    openChapter,
    activeRibbonNode,
    closeAndContinueTo,
    propelKittyToNode,
  ]);

  const handleFetchProfile = async (
    rawInput: string
  ): Promise<
    { ok: true; profile: WrappedProfile } | { ok: false; error: string }
  > => {
    const cleaned = parseGitHubUsername(rawInput);
    if (!cleaned) {
      return { ok: false, error: "Enter a valid GitHub username or link." };
    }

    setIsLoadingProfile(true);
    try {
      const res = await fetch(
        `/api/github?username=${encodeURIComponent(cleaned)}`
      );
      const body = (await res.json()) as WrappedProfile & { error?: string };

      if (!res.ok) {
        return {
          ok: false,
          error: body.error || `Could not load @${cleaned} from GitHub.`,
        };
      }

      return { ok: true, profile: body };
    } catch {
      return {
        ok: false,
        error: "Network error reaching GitHub. Check your connection.",
      };
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleRevealProfile = (loadedProfile: WrappedProfile) => {
    cardRefs.current.forEach((el) => {
      if (el) gsap.set(el, { autoAlpha: 1 });
    });
    transitionLockRef.current = false;
    setProfile(loadedProfile);
    setPersona(loadedProfile.detectedPersona);
    activeSlideRef.current = null;
    openChapterRef.current = null;
    morphRectRef.current = null;
    kittyPhysRef.current = {
      x: 4.5,
      v: 0,
      facingLeft: false,
      impactScale: 1,
      distance: 0,
      settledTicks: 0,
      leanAngle: 0,
      targetNode: null,
      openOnSettle: false,
      impactVel: 0,
      ribbonDip: 0,
      ribbonDipVel: 0,
      lastActiveNode: 0,
    };
    setOpenChapter(null);
    setActiveRibbonNode(0);
    setActiveRepoIdx(0);
    setCadenceView("output");
    setHoveredMonthIdx(null);
    setHoveredDay(null);
    setHasEntered(true);
    if (typeof window !== "undefined" && !loadedProfile.isDemo) {
      window.history.replaceState(
        null,
        "",
        `/?u=${encodeURIComponent(loadedProfile.username)}`
      );
    }
  };

  const handleBackToGate = () => {
    cardRefs.current.forEach((el) => {
      if (el) gsap.set(el, { autoAlpha: 1 });
    });
    transitionLockRef.current = false;
    activeSlideRef.current = null;
    openChapterRef.current = null;
    morphRectRef.current = null;
    setOpenChapter(null);
    setHasEntered(false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/");
    }
  };

  // Support direct shareable links like /?u=gaearon (StrictMode safe)
  useEffect(() => {
    const rawQueryUser =
      searchParams.get("u") || searchParams.get("username") || "";
    const cleaned = parseGitHubUsername(rawQueryUser);
    if (!cleaned || bootedFromQueryRef.current) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/github?username=${encodeURIComponent(cleaned)}`
        );
        if (!res.ok || cancelled) return;
        const body = (await res.json()) as WrappedProfile;
        if (!cancelled && body?.username) {
          bootedFromQueryRef.current = true;
          cardRefs.current.forEach((el) => {
            if (el) gsap.set(el, { autoAlpha: 1 });
          });
          transitionLockRef.current = false;
          setProfile(body);
          setPersona(body.detectedPersona);
          activeSlideRef.current = null;
          openChapterRef.current = null;
          morphRectRef.current = null;
          setOpenChapter(null);
          setActiveRibbonNode(0);
          setActiveRepoIdx(0);
          setCadenceView("output");
          setHoveredMonthIdx(null);
          setHoveredDay(null);
          setHasEntered(true);
        }
      } catch {
        // Stay gracefully on the entry screen if query fetch fails
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const isGirl = persona === "girl";
  const firstName =
    profile.displayName.split(/\s+/)[0] || profile.username;

  const levelColor = (level: number) => {
    if (isGirl) {
      return (
        ["#EFE6E1", "#DFC0B9", "#C88E84", "#AD675C", "#7D3B32"][level] ||
        "#EFE6E1"
      );
    }
    return (
      ["#EFE8DE", "#D9C2AC", "#B88B66", "#8C5834", "#472916"][level] ||
      "#EFE8DE"
    );
  };

  const nodePreviewImage = (idx: number) => {
    if (idx === 0) return profile.avatarUrl || heroSlot.imageUrl;
    if (idx === 1) return velocitySlot.imageUrl;
    if (idx === 2) return tracklistSlot.imageUrl;
    if (idx === 3) return moodSlotA.imageUrl;
    return moodSlotB.imageUrl;
  };

  const followingBoard = useMemo(
    () => profile.followingLeaderboard ?? [],
    [profile.followingLeaderboard]
  );
  const selfLeaderboardEntry = useMemo(
    () => followingBoard.find((entry) => entry.isSelf) ?? null,
    [followingBoard]
  );
  const maxBoardCommits = useMemo(
    () => Math.max(1, ...followingBoard.map((entry) => entry.commits2026)),
    [followingBoard]
  );
  const topContributed = profile.mostContributedRepo ?? null;
  const contributedProjects = profile.topContributedRepos ?? [];

  const nodeSubtitle = (idx: number) => {
    if (idx === 0)
      return `${profile.estimatedCommits.toLocaleString()} contributions`;
    if (idx === 1) {
      if (selfLeaderboardEntry && followingBoard.length > 1) {
        return `${profile.longestStreakDays}d streak · Rank #${selfLeaderboardEntry.rank}`;
      }
      return `${profile.longestStreakDays}d streak · ${profile.peakDay}`;
    }
    if (idx === 2) {
      if (topContributed) {
        return `${topContributed.name} · ${topContributed.commits2026.toLocaleString()} commits`;
      }
      return `${profile.publicRepos} repos · ${profile.totalStars.toLocaleString()} stars`;
    }
    if (idx === 3)
      return `${profile.topLanguages[0]?.name || "TypeScript"} · ${profile.topLanguages[0]?.percentage || 100
        }%`;
    return `${profile.pullRequestsCount} PRs · 2026 Poster`;
  };

  const ribbonTicker = `${profile.estimatedCommits.toLocaleString()} CONTRIBUTIONS  ·  ${profile.pullRequestsCount} PULL REQUESTS  ·  ${profile.publicRepos} REPOSITORIES  ·  ${(
    profile.topLanguages[0]?.name || "TYPESCRIPT"
  ).toUpperCase()}  ·  ${profile.longestStreakDays} DAY STREAK  ·  ${profile.followers.toLocaleString()} FOLLOWERS  ·  `;

  if (!hasEntered) {
    return (
      <>
        <div className="film-grain" aria-hidden="true" />
        <EntryGate
          onFetchProfile={handleFetchProfile}
          onRevealProfile={handleRevealProfile}
          isLoading={isLoadingProfile}
        />
      </>
    );
  }

  return (
    <div className="relative h-dvh w-screen overflow-hidden overscroll-none bg-[var(--bg-primary)] select-none">
      {/* Unsealing Curtain */}
      <div
        ref={storyCurtainRef}
        className="pointer-events-none fixed inset-0 z-50 bg-[#17110D]"
      />

      <div className="film-grain" aria-hidden="true" />

      {/* =================================================================== */}
      {/* ARCHITECTURAL TOP RULE BAR                                          */}
      {/* ================================================================= */}
      <header className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b hairline-border bg-[var(--bg-primary)]/95 px-6 backdrop-blur-sm sm:px-10">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleBackToGate}
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
          >
            <BrandLogo size={22} />
            <ArrowLeft className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>@{profile.username}</span>
          </button>

          {openChapter !== null && (
            <button
              type="button"
              onClick={() => closeAndContinueTo(null)}
              className="border-l hairline-border pl-5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]"
            >
              Overview
            </button>
          )}
        </div>

        <nav className="hidden items-center gap-6 md:flex">
          {CHAPTER_NODES.map((node) => {
            const isActive = openChapter === node.index;
            return (
              <button
                key={node.name}
                type="button"
                onClick={() => {
                  if (openChapter === node.index) return;
                  if (openChapter === null) {
                    propelKittyToNode(node.index);
                  } else {
                    closeAndContinueTo(node.index);
                  }
                }}
                className={`relative py-1 text-xs transition-colors ${isActive
                  ? "font-semibold text-[var(--accent)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
              >
                <span className="mr-1.5 font-editorial italic">
                  {node.roman}
                </span>
                <span>{node.name}</span>
                {isActive && (
                  <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </nav>

        <span className="font-editorial text-base italic text-[var(--text-muted)]">
          {openChapter !== null
            ? `0${openChapter + 1} / 05`
            : `${firstName} · 2026`}
        </span>
      </header>

      {/* =================================================================== */}
      {/* ONE-PAGE EXHIBITION RIBBON OVERVIEW + DANCING KITTY                 */}
      {/* ================================================================= */}
      <div className="mt-14 flex h-[calc(100dvh-3.5rem)] w-full flex-col overflow-y-auto md:overflow-hidden">
        {/* Upper Editorial Summary Banner */}
        <div
          ref={overviewHeroRef}
          className="relative z-10 flex shrink-0 flex-col justify-between gap-3 border-b hairline-border px-5 py-3.5 sm:px-10 md:flex-row md:items-end md:py-4"
        >
          <div>
            <p
              data-reveal=""
              className="font-editorial text-sm italic text-[var(--accent)]"
            >
              {profile.location.startsWith("Member since")
                ? `${profile.location} · 2026`
                : `${profile.location} · 2026`}
            </p>
            <h2
              data-reveal=""
              className="mt-1 max-w-2xl font-kinetic text-[clamp(1.38rem,min(2.7vw,4.1dvh),2.35rem)] font-medium leading-[1.06] tracking-[-0.02em] text-[var(--text-primary)]"
            >
              <em
                data-count-to={profile.estimatedCommits}
                className="font-editorial font-normal italic text-[var(--accent)]"
              >
                {profile.estimatedCommits.toLocaleString()}
              </em>{" "}
              contributions,{" "}
              <em
                data-count-to={profile.pullRequestsCount}
                className="font-editorial font-normal italic text-[var(--accent)]"
              >
                {profile.pullRequestsCount.toLocaleString()}
              </em>{" "}
              pull requests &amp;{" "}
              <em
                data-count-to={profile.publicRepos}
                className="font-editorial font-normal italic text-[var(--accent)]"
              >
                {profile.publicRepos.toLocaleString()}
              </em>{" "}
              repositories.
            </h2>
          </div>

          <div
            data-reveal=""
            className="flex flex-col items-start gap-2 md:items-end"
          >
            <div className="flex items-center gap-5 text-xs text-[var(--text-muted)]">
              <span>
                <strong
                  data-count-to={profile.followers}
                  className="font-medium text-[var(--text-primary)]"
                >
                  {profile.followers.toLocaleString()}
                </strong>{" "}
                followers
              </span>
              <span>
                <strong
                  data-count-to={profile.following}
                  className="font-medium text-[var(--text-primary)]"
                >
                  {profile.following.toLocaleString()}
                </strong>{" "}
                following
              </span>
              <span>
                Primary:{" "}
                <strong className="font-medium text-[var(--text-primary)]">
                  {profile.topLanguages[0]?.name || "TypeScript"}
                </strong>
              </span>
              {topContributed && (
                <span className="hidden xl:inline">
                  Most committed:{" "}
                  <strong className="font-medium text-[var(--text-primary)]">
                    {topContributed.name} (
                    <span data-count-to={topContributed.commits2026}>
                      {topContributed.commits2026.toLocaleString()}
                    </span>
                    )
                  </strong>
                </span>
              )}
            </div>

            {profile.links.length > 0 && (
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {profile.links.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-primary)] underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3 w-3 text-[var(--text-muted)]" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Dedicated Ribbon + Cards + Dancing ASCII Kitty Stage */}
        <div
          ref={ribbonStageRef}
          className="relative hidden flex-1 md:block"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            {CHAPTER_NODES.map((node) => (
              <div
                key={node.roman}
                style={{ left: `${node.xPct}%` }}
                className="absolute top-0 bottom-0 w-[1px] bg-[var(--text-primary)]/[0.045]"
              />
            ))}
          </div>

          <svg
            viewBox={`0 0 ${ribbonSize.w} ${ribbonSize.h}`}
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            aria-hidden="true"
          >
            <path
              ref={ribbonEdgeRef}
              d={buildPixelRibbonPath(
                CHAPTER_NODES,
                ribbonSize.w,
                ribbonSize.h,
                0
              )}
              fill="none"
              stroke="var(--accent-secondary)"
              strokeOpacity="0.24"
              strokeWidth="52"
              strokeLinecap="round"
            />

            <path
              id="kinetic-ribbon-band"
              ref={ribbonBandRef}
              d={buildPixelRibbonPath(
                CHAPTER_NODES,
                ribbonSize.w,
                ribbonSize.h,
                0
              )}
              fill="none"
              stroke={isGirl ? "#2B191B" : "#1F150F"}
              strokeWidth="42"
              strokeLinecap="round"
            />

            <text
              fill="#FAF7F2"
              fillOpacity="0.88"
              fontSize="12"
              fontWeight="500"
              letterSpacing="2.4"
              dy="4"
            >
              <textPath
                ref={ribbonTextPathRef}
                href="#kinetic-ribbon-band"
                startOffset="0%"
              >
                {ribbonTicker.repeat(4)}
              </textPath>
            </text>
          </svg>

          {/* All 5 Smooth-Cornered Cards — solid upfront above the ribbon curve */}
          {CHAPTER_NODES.map((node) => {
            const imgUrl = nodePreviewImage(node.index);
            const isHighlighted = activeRibbonNode === node.index;
            return (
              <button
                key={node.name}
                ref={(el) => {
                  cardRefs.current[node.index] = el;
                }}
                type="button"
                onClick={() => {
                  if (transitionLockRef.current) return;
                  propelKittyToNode(node.index);
                }}
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                  transform: "translate(-50%, -50%)",
                }}
                className="group absolute z-10 w-32 text-left hover:z-[15] lg:w-[clamp(7.8rem,15.5dvh,9.75rem)] xl:w-[clamp(8.5rem,17.5dvh,10.75rem)]"
              >
                <div className="map-node-inner relative transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]">
                  <div
                    ref={(el) => {
                      cardFrameRefs.current[node.index] = el;
                    }}
                    className={`aspect-[4/4.1] w-full overflow-hidden rounded-2xl border bg-[#FAF7F2] transition-all duration-300 group-hover:border-[var(--accent)] ${isHighlighted
                      ? "border-[var(--accent)] shadow-[0_24px_60px_rgba(29,22,18,0.2)]"
                      : "border-[#1F150F]/18 shadow-[0_18px_45px_rgba(29,22,18,0.12)]"
                      }`}
                  >
                    {imgUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgUrl}
                        alt={node.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                  </div>

                  <div className="pointer-events-none absolute top-full right-0 left-0 pt-2.5 px-1">
                    <div className="flex items-baseline justify-between">
                      <span className="font-editorial text-xl italic text-[var(--text-primary)]">
                        {node.name}
                      </span>
                      <span className="font-editorial text-xs italic text-[var(--accent)]">
                        {node.roman}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)]">
                      {nodeSubtitle(node.index)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}

          {/* THE FORCE-PROPELLED RUNNING ASCII KITTY ON THE RIBBON */}
          <div
            ref={kittyWalkerRef}
            className="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
          >
            <DancingKittySprite physicsRef={kittyPhysRef} size="md" />
          </div>

          <div className="pointer-events-none absolute right-10 bottom-4 text-[11px] text-[var(--text-muted)]">
            Scroll or click any card to open
          </div>
        </div>

        {/* Mobile Vertical Timeline */}
        <div className="space-y-4 px-6 py-6 md:hidden">
          {CHAPTER_NODES.map((node) => {
            const imgUrl = nodePreviewImage(node.index);
            return (
              <button
                key={node.name}
                type="button"
                onClick={() => {
                  if (transitionLockRef.current) return;
                  propelKittyToNode(node.index);
                }}
                className="flex w-full items-center gap-4 border-b hairline-border pb-4 text-left"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border hairline-border bg-[var(--bg-elevated)]">
                  {imgUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={node.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] tracking-[0.14em] text-[var(--accent)] uppercase">
                    Chapter {node.roman}
                  </p>
                  <p className="mt-0.5 font-editorial text-2xl italic text-[var(--text-primary)]">
                    {node.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {nodeSubtitle(node.index)}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* FULL-WINDOW EXPANDED CHAPTER (FLASH-FREE SMALL-TO-FULL BOX MORPH)    */}
      {/* =================================================================== */}
      {openChapter !== null && (
        <div
          ref={fullOverlayRef}
          style={{ visibility: "hidden" }}
          className="fixed z-30 flex items-center justify-center overflow-hidden border border-[#1F150F]/15 bg-[var(--bg-primary)]"
        >
          {/* Origin Card Artwork Bridge — crossfades cleanly while inflating or shrinking */}
          <div
            ref={overlayCoverRef}
            className="pointer-events-none absolute inset-0 z-30 overflow-hidden bg-[var(--bg-elevated)]"
          >
            {nodePreviewImage(openChapter) && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={nodePreviewImage(openChapter) || undefined}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
          </div>

          {/* Full-Window Spread pinned at full size so content never wraps mid-morph */}
          <div
            ref={overlayContentRef}
            className="flex h-[calc(100dvh-3.5rem)] w-screen shrink-0 flex-col overflow-hidden bg-[var(--bg-primary)]"
          >
          {/* Active Full-Screen Chapter Content */}
          <div className="relative flex-1 overflow-hidden">
            {/* SLIDE 01: OVERTURE */}
            <div
              ref={(el) => {
                slideRefs.current[0] = el;
              }}
              className="absolute inset-0 overflow-y-auto overscroll-contain bg-[var(--bg-primary)] lg:overflow-hidden"
            >
              <div className="grid min-h-full lg:h-full lg:min-h-0 lg:grid-cols-[1.08fr_0.92fr]">
                <div className="flex h-full min-h-0 flex-col border-b hairline-border lg:border-r lg:border-b-0">
                  <div
                    className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto overscroll-contain px-5 py-4 sm:px-8 sm:py-5 lg:px-10 lg:py-5"
                  >
                    <div
                      data-reveal=""
                      className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]"
                    >
                      <span>{profile.location}</span>
                      <span>
                        {profile.company
                          ? `${profile.company} · Since ${profile.memberSinceYear}`
                          : profile.location.startsWith("Member since")
                          ? "GitHub · 2026"
                          : `Since ${profile.memberSinceYear}`}
                      </span>
                    </div>

                    <div className="my-auto py-2">
                      <h1
                        data-reveal=""
                        className="font-kinetic text-[clamp(1.85rem,min(3.8vw,5.6dvh),3.45rem)] font-normal leading-[1.01] tracking-[-0.025em]"
                      >
                        <em className="font-editorial font-normal italic text-[var(--accent)]">
                          {firstName}&rsquo;s
                        </em>{" "}
                        <br />
                        2026 Year <br />
                        on GitHub.
                      </h1>

                      <div data-reveal="" className="mt-3 max-w-lg space-y-2">
                        <p className="text-[13px] leading-relaxed text-[var(--text-primary)] sm:text-sm">
                          {profile.bio}
                        </p>

                        {profile.readmeExcerpt && (
                          <p className="line-clamp-2 border-l border-[var(--hairline-strong)] pl-3 text-xs leading-relaxed text-[var(--text-muted)]">
                            {profile.readmeExcerpt}
                          </p>
                        )}
                      </div>

                      {/* Direct Highlights Rows (always visible, no tabs) */}
                      <div className="mt-3 max-w-lg text-xs">
                        <div
                          data-draw-rule=""
                          className="h-[1px] w-full bg-[var(--hairline)]"
                        />
                        {topContributed && (
                          <button
                            data-stagger-row=""
                            type="button"
                            onClick={() => closeAndContinueTo(2)}
                            className="flex w-full items-center justify-between border-b hairline-border py-1.5 text-left transition-colors hover:text-[var(--accent)]"
                          >
                            <span className="text-[var(--text-muted)]">
                              Most committed
                            </span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {topContributed.name} ·{" "}
                              <span data-count-to={topContributed.commits2026}>
                                {topContributed.commits2026.toLocaleString()}
                              </span>{" "}
                              commits →
                            </span>
                          </button>
                        )}
                        <button
                          data-stagger-row=""
                          type="button"
                          onClick={() => closeAndContinueTo(1)}
                          className="flex w-full items-center justify-between border-b hairline-border py-1.5 text-left transition-colors hover:text-[var(--accent)]"
                        >
                          <span className="text-[var(--text-muted)]">
                            Coding rhythm
                          </span>
                          <span className="font-medium text-[var(--text-primary)]">
                            <span
                              data-count-to={profile.weekdayPct}
                              data-count-suffix="%"
                            >
                              {profile.weekdayPct}%
                            </span>{" "}
                            weekday ·{" "}
                            <span
                              data-count-to={profile.weekendPct}
                              data-count-suffix="%"
                            >
                              {profile.weekendPct}%
                            </span>{" "}
                            weekend ·{" "}
                            <span
                              data-count-to={profile.longestStreakDays}
                              data-count-suffix="d"
                            >
                              {profile.longestStreakDays}d
                            </span>{" "}
                            streak →
                          </span>
                        </button>
                        <button
                          data-stagger-row=""
                          type="button"
                          onClick={() => closeAndContinueTo(2)}
                          className="flex w-full items-center justify-between border-b hairline-border py-1.5 text-left transition-colors hover:text-[var(--accent)]"
                        >
                          <span className="text-[var(--text-muted)]">
                            Code split
                          </span>
                          <span className="font-medium text-[var(--text-primary)]">
                            <span data-count-to={profile.ownPrsCount}>
                              {profile.ownPrsCount}
                            </span>{" "}
                            own PRs ·{" "}
                            <span data-count-to={profile.externalPrsCount}>
                              {profile.externalPrsCount}
                            </span>{" "}
                            external OSS PRs →
                          </span>
                        </button>
                        <button
                          data-stagger-row=""
                          type="button"
                          onClick={() => closeAndContinueTo(1)}
                          className="flex w-full items-center justify-between border-b hairline-border py-1.5 text-left transition-colors hover:text-[var(--accent)]"
                        >
                          <span className="text-[var(--text-muted)]">
                            Following circle
                          </span>
                          <span className="font-medium text-[var(--text-primary)]">
                            Rank{" "}
                            <span
                              data-count-to={selfLeaderboardEntry?.rank ?? 1}
                              data-count-prefix="#"
                            >
                              #{selfLeaderboardEntry?.rank ?? 1}
                            </span>{" "}
                            of{" "}
                            <span
                              data-count-to={Math.max(1, followingBoard.length)}
                            >
                              {Math.max(1, followingBoard.length)}
                            </span>{" "}
                            builders →
                          </span>
                        </button>
                      </div>

                      {profile.links.length > 0 && (
                        <div
                          data-reveal=""
                          className="mt-3 flex flex-wrap items-center gap-5 pt-0.5"
                        >
                          {profile.links.map((link) => (
                            <a
                              key={link.url}
                              href={link.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)] underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
                            >
                              <span>{link.label}</span>
                              <ArrowUpRight className="h-3 w-3 text-[var(--text-muted)]" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 bg-[#1F150F] px-5 py-3.5 text-[#FAF7F2] sm:px-8 sm:py-4 lg:px-10">
                    <div className="grid grid-cols-2 gap-3 border-b border-white/12 pb-3 sm:grid-cols-4">
                      <div data-reveal="">
                        <p className="text-[11px] text-[#FAF7F2]/60">
                          Contributions
                        </p>
                        <p
                          data-count-to={profile.estimatedCommits}
                          className="mt-0.5 font-editorial text-2xl italic text-[#E8C79B] xl:text-3xl"
                        >
                          {profile.estimatedCommits.toLocaleString()}
                        </p>
                      </div>
                      <div data-reveal="">
                        <p className="text-[11px] text-[#FAF7F2]/60">
                          PRs raised
                        </p>
                        <p
                          data-count-to={profile.pullRequestsCount}
                          className="mt-0.5 font-editorial text-2xl italic xl:text-3xl"
                        >
                          {profile.pullRequestsCount.toLocaleString()}
                        </p>
                      </div>
                      <div data-reveal="">
                        <p className="text-[11px] text-[#FAF7F2]/60">
                          Public repos
                        </p>
                        <p
                          data-count-to={profile.publicRepos}
                          className="mt-0.5 font-editorial text-2xl italic xl:text-3xl"
                        >
                          {profile.publicRepos.toLocaleString()}
                        </p>
                      </div>
                      <div data-reveal="">
                        <p className="text-[11px] text-[#FAF7F2]/60">
                          Primary stack
                        </p>
                        <p className="mt-0.5 truncate font-editorial text-2xl italic xl:text-3xl">
                          {profile.topLanguages[0]?.name || "TypeScript"}
                        </p>
                      </div>
                    </div>

                    <div
                      data-reveal=""
                      className="mt-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-xs text-[#FAF7F2]/75">
                        <span data-count-to={profile.followers}>
                          {profile.followers.toLocaleString()}
                        </span>{" "}
                        followers ·{" "}
                        <span data-count-to={profile.following}>
                          {profile.following.toLocaleString()}
                        </span>{" "}
                        following ·{" "}
                        <span data-count-to={profile.mergedPullRequestsCount}>
                          {profile.mergedPullRequestsCount.toLocaleString()}
                        </span>{" "}
                        merged PRs
                        {topContributed
                          ? ` · Top: ${topContributed.name} (${topContributed.commits2026.toLocaleString()} commits)`
                          : ` · Since ${profile.memberSinceYear}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => closeAndContinueTo(1)}
                        className="group inline-flex items-center gap-2 text-xs font-medium text-[#E8C79B] transition-opacity hover:opacity-80"
                      >
                        <span>Next: Activity</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-[var(--bg-elevated)] p-6 sm:p-8 lg:flex">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-10 right-4 font-editorial text-[10rem] italic leading-none text-[var(--accent)]/[0.06] xl:text-[14rem]"
                  >
                    26
                  </span>

                  <div
                    data-float-media=""
                    className="relative z-10 w-full max-w-[min(365px,46dvh)]"
                  >
                    <div className="mb-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-editorial italic">
                        Profile portrait
                      </span>
                      <span>
                        <span data-count-to={profile.followers}>
                          {profile.followers.toLocaleString()}
                        </span>{" "}
                        followers ·{" "}
                        <span data-count-to={profile.following}>
                          {profile.following.toLocaleString()}
                        </span>{" "}
                        following
                      </span>
                    </div>

                    <AvatarAsciiCanvas
                      avatarUrl={profile.avatarUrl}
                      fallbackUrl={heroSlot.imageUrl}
                      persona={persona}
                      username={profile.username}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SLIDE 02: CADENCE */}
            <div
              ref={(el) => {
                slideRefs.current[1] = el;
              }}
              className="absolute inset-0 overflow-y-auto overscroll-contain bg-[var(--bg-primary)] lg:overflow-hidden"
            >
              <div className="grid min-h-full lg:h-full lg:min-h-0 lg:grid-cols-[0.82fr_1.18fr]">
                <div
                  className="flex min-h-0 flex-col justify-between overflow-y-auto overscroll-contain bg-[#1F150F] p-5 text-[#FAF7F2] sm:p-7 lg:p-8"
                >
                  <div
                    data-reveal=""
                    className="flex items-center justify-between text-xs text-[#E8C79B]"
                  >
                    <span className="font-editorial text-sm italic">
                      02 · Activity
                    </span>
                    <span className="text-[#FAF7F2]/70">
                      <span data-count-to={profile.activeDaysCount}>
                        {profile.activeDaysCount}
                      </span>{" "}
                      active days
                    </span>
                  </div>

                  <div className="my-3 flex items-center gap-5 lg:block lg:space-y-4">
                    <div
                      data-float-media=""
                      className="hidden w-[clamp(5.5rem,11dvh,8.5rem)] overflow-hidden rounded-xl lg:block"
                    >
                      <EditorialArtwork
                        slot={velocitySlot}
                        persona={persona}
                        aspectClass="aspect-[4/4.2]"
                      />
                    </div>

                    <div data-reveal="">
                      <p className="text-xs text-[#FAF7F2]/65">
                        Total 2026 Contributions
                      </p>
                      <span
                        data-count-to={profile.estimatedCommits}
                        className="mt-1 block font-editorial text-[clamp(2.4rem,min(4.8vw,6.8dvh),4.4rem)] italic leading-none text-[#E8C79B]"
                      >
                        {profile.estimatedCommits.toLocaleString()}
                      </span>
                      {profile.yoyGrowthPercent !== null && (
                        <p className="mt-2 text-xs text-[#FAF7F2]/75">
                          <span
                            data-count-to={profile.yoyGrowthPercent}
                            data-count-sign="signed"
                            data-count-suffix="%"
                            className="font-editorial text-sm italic text-[#E8C79B]"
                          >
                            {profile.yoyGrowthPercent >= 0
                              ? `+${profile.yoyGrowthPercent}%`
                              : `${profile.yoyGrowthPercent}%`}
                          </span>{" "}
                          vs 2025 (
                          <span data-count-to={profile.contributions2025 ?? 0}>
                            {(profile.contributions2025 ?? 0).toLocaleString()}
                          </span>
                          )
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-white/15 pt-3 text-xs">
                    <div className="grid grid-cols-2 gap-4">
                      <div data-reveal="">
                        <p className="text-[#FAF7F2]/55">Longest Streak</p>
                        <p
                          data-count-to={profile.longestStreakDays}
                          data-count-suffix=" Days"
                          className="mt-1 font-editorial text-2xl italic"
                        >
                          {profile.longestStreakDays} Days
                        </p>
                      </div>
                      <div data-reveal="">
                        <p className="text-[#FAF7F2]/55">Weekly Rhythm</p>
                        <p className="mt-1 font-editorial text-2xl italic">
                          {profile.peakDay}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#FAF7F2]/65">
                          <span
                            data-count-to={profile.weekdayPct}
                            data-count-suffix="%"
                          >
                            {profile.weekdayPct}%
                          </span>{" "}
                          weekday ·{" "}
                          <span
                            data-count-to={profile.weekendPct}
                            data-count-suffix="%"
                          >
                            {profile.weekendPct}%
                          </span>{" "}
                          weekend
                        </p>
                      </div>
                    </div>

                    <div
                      data-reveal=""
                      className="grid grid-cols-2 gap-4 border-t border-white/10 pt-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[#FAF7F2]/55">Most Committed Project</p>
                        <p className="mt-0.5 truncate font-medium text-[#E8C79B]">
                          {topContributed ? (
                            <>
                              {topContributed.name} ·{" "}
                              <span data-count-to={topContributed.commits2026}>
                                {topContributed.commits2026.toLocaleString()}
                              </span>{" "}
                              commits
                            </>
                          ) : (
                            "GitHub 2026"
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#FAF7F2]/55">Following Rank (2026)</p>
                        <button
                          type="button"
                          onClick={() =>
                            setCadenceView((v) =>
                              v === "leaderboard" ? "output" : "leaderboard"
                            )
                          }
                          className="mt-0.5 inline-flex items-center gap-1 font-medium text-[#E8C79B] underline decoration-[#E8C79B]/40 underline-offset-4 transition-opacity hover:opacity-80"
                        >
                          <span>
                            <span
                              data-count-to={selfLeaderboardEntry?.rank ?? 1}
                              data-count-prefix="#"
                            >
                              #{selfLeaderboardEntry?.rank ?? 1}
                            </span>{" "}
                            of{" "}
                            <span
                              data-count-to={Math.max(1, followingBoard.length)}
                            >
                              {Math.max(1, followingBoard.length)}
                            </span>{" "}
                            ·{" "}
                            {cadenceView === "leaderboard"
                              ? "Show Output"
                              : "Leaderboard"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="flex min-h-0 flex-col justify-center gap-4 overflow-y-auto overscroll-contain bg-[var(--bg-primary)] p-5 sm:p-7 lg:p-8"
                >
                  {/* Switcher between 2026 Output/Matrix and Following Commits Leaderboard */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline-border pb-3">
                    <div className="flex items-center gap-5">
                      <button
                        type="button"
                        onClick={() => setCadenceView("output")}
                        className={`relative pb-1 text-xs transition-colors ${
                          cadenceView === "output"
                            ? "font-semibold text-[var(--text-primary)]"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span>Output &amp; 365-Day Matrix</span>
                        {cadenceView === "output" && (
                          <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--accent)]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setCadenceView("leaderboard")}
                        className={`relative pb-1 text-xs transition-colors ${
                          cadenceView === "leaderboard"
                            ? "font-semibold text-[var(--text-primary)]"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span>
                          Following Leaderboard
                          {followingBoard.length > 1
                            ? ` (#${selfLeaderboardEntry?.rank ?? 1})`
                            : ""}
                        </span>
                        {cadenceView === "leaderboard" && (
                          <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--accent)]" />
                        )}
                      </button>
                    </div>

                    <span className="font-editorial text-base italic text-[var(--accent)]">
                      2026
                    </span>
                  </div>

                  {cadenceView === "output" ? (
                    <>
                      <div className="border-b hairline-border pb-4">
                        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {hoveredMonthIdx !== null
                                ? `${MONTH_LABELS[hoveredMonthIdx]} — ${(
                                    profile.monthlyCounts[hoveredMonthIdx] ?? 0
                                  ).toLocaleString()} contributions`
                                : "Monthly Output"}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              Best day: {profile.bestDaySummary} · Best week:{" "}
                              {profile.bestWeekSummary}
                            </p>
                          </div>
                        </div>

                        <div className="grid h-24 grid-cols-12 items-end gap-2 sm:gap-3 lg:h-[clamp(5.75rem,13dvh,7.75rem)]">
                          {profile.monthlyActivity.map((val, idx) => {
                            const isHovered = hoveredMonthIdx === idx;
                            const monthCount = profile.monthlyCounts[idx] ?? 0;
                            return (
                              <div
                                key={MONTH_LABELS[idx]}
                                onMouseEnter={() => setHoveredMonthIdx(idx)}
                                onMouseLeave={() => setHoveredMonthIdx(null)}
                                className="flex h-full cursor-pointer flex-col items-center justify-end gap-1.5"
                              >
                                <span
                                  className={`text-[9px] tabular-nums transition-opacity duration-200 ${
                                    isHovered || val >= 75
                                      ? "font-medium text-[var(--accent)] opacity-100"
                                      : "text-[var(--text-muted)] opacity-0"
                                  }`}
                                >
                                  {monthCount > 0 ? monthCount : ""}
                                </span>
                                <div className="relative flex h-full w-full items-end overflow-hidden rounded-t-sm bg-[var(--bg-elevated)]/65">
                                  <div
                                    className="month-bar-fill w-full origin-bottom rounded-t-sm transition-colors duration-200 will-change-transform"
                                    style={{
                                      height: `${Math.max(8, val)}%`,
                                      background:
                                        isHovered || val >= 75
                                          ? "var(--accent)"
                                          : "rgba(122,75,42,0.28)",
                                    }}
                                  />
                                </div>
                                <span
                                  className={`text-[10px] font-medium transition-colors ${
                                    isHovered
                                      ? "text-[var(--accent)]"
                                      : "text-[var(--text-muted)]"
                                  }`}
                                >
                                  {MONTH_LABELS[idx]}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {heatmapWeeks.length > 0 && (
                        <div>
                          <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {hoveredDay
                                ? `${hoveredDay.count} contributions on ${hoveredDay.date}`
                                : "365-Day Contribution Matrix"}
                            </span>
                            <span>Peak ~{profile.peakHour}</span>
                          </div>
                          <div
                            data-allow-scroll="true"
                            className="overflow-x-auto pb-1"
                          >
                            <div className="inline-flex gap-[3px]">
                              {heatmapWeeks.map((week, wIdx) => (
                                <div
                                  key={wIdx}
                                  className="matrix-week-col flex flex-col gap-[3px] will-change-transform"
                                >
                                  {week.map((day) => (
                                    <div
                                      key={day.date}
                                      onMouseEnter={() => setHoveredDay(day)}
                                      onMouseLeave={() => setHoveredDay(null)}
                                      className="h-2.5 w-2.5 rounded-[2px] transition-transform duration-150 hover:scale-125"
                                      style={{
                                        backgroundColor: levelColor(day.level),
                                      }}
                                    />
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div ref={leaderboardPanelRef} className="flex flex-col gap-3">
                      <div
                        data-reveal=""
                        className="flex items-baseline justify-between"
                      >
                        <div>
                          <h3 className="font-editorial text-2xl italic text-[var(--text-primary)] sm:text-3xl">
                            Following Hierarchy · 2026 Commits
                          </h3>
                          <p className="text-xs text-[var(--text-muted)]">
                            Ranked by verified 2026 GitHub contributions across
                            developers you follow
                          </p>
                        </div>
                        <span className="text-xs text-[var(--text-muted)]">
                          <span data-count-to={followingBoard.length}>
                            {followingBoard.length}
                          </span>{" "}
                          {followingBoard.length === 1 ? "profile" : "builders"}
                        </span>
                      </div>

                      <div
                        data-allow-scroll="true"
                        className="max-h-[calc(100dvh-18rem)] divide-y divide-[var(--hairline)] overflow-y-auto overscroll-contain border-y hairline-border pr-1"
                      >
                        {followingBoard.map((entry) => {
                          const barPct = Math.max(
                            6,
                            Math.round((entry.commits2026 / maxBoardCommits) * 100)
                          );
                          return (
                            <div
                              key={entry.username}
                              data-stagger-row=""
                              className={`flex items-center gap-3 py-2.5 px-2 transition-colors ${
                                entry.isSelf
                                  ? "bg-[var(--bg-elevated)]"
                                  : "hover:bg-[var(--bg-elevated)]/50"
                              }`}
                            >
                              <span
                                className={`w-7 shrink-0 font-editorial text-lg italic ${
                                  entry.rank === 1
                                    ? "text-[var(--accent)]"
                                    : "text-[var(--text-muted)]"
                                }`}
                              >
                                {String(entry.rank).padStart(2, "0")}
                              </span>

                              <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border hairline-border bg-[#1F150F] text-xs font-medium text-[#FAF7F2]">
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
                                <div className="flex items-center gap-2">
                                  <a
                                    href={entry.profileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="truncate text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                                  >
                                    @{entry.username}
                                  </a>
                                  {entry.isSelf && (
                                    <span className="rounded-full bg-[#1F150F] px-2 py-0.5 text-[10px] text-[#E8C79B]">
                                      you
                                    </span>
                                  )}
                                  {entry.rank === 1 && (
                                    <span className="text-[10px] font-medium text-[var(--accent)]">
                                      #1 Leader
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                                  <div
                                    data-bar-fill=""
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${barPct}%`,
                                      backgroundColor: entry.isSelf
                                        ? "var(--accent)"
                                        : "#1F150F",
                                      opacity: entry.isSelf ? 1 : 0.45,
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="shrink-0 text-right">
                                <p
                                  data-count-to={entry.commits2026}
                                  className="font-editorial text-lg italic text-[var(--text-primary)]"
                                >
                                  {entry.commits2026.toLocaleString()}
                                </p>
                                <p className="text-[10px] text-[var(--text-muted)]">
                                  commits
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {followingBoard.length <= 1 && (
                        <p className="text-xs text-[var(--text-muted)]">
                          Follow other developers on GitHub to rank 2026 commit
                          totals head-to-head in this leaderboard.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SLIDE 03: REPOSITORIES */}
            <div
              ref={(el) => {
                slideRefs.current[2] = el;
              }}
              className="absolute inset-0 overflow-y-auto overscroll-contain bg-[var(--bg-elevated)] lg:overflow-hidden"
            >
              <div className="grid min-h-full lg:h-full lg:min-h-0 lg:grid-cols-[0.88fr_1.12fr]">
                <div
                  className="flex min-h-0 flex-col justify-between overflow-y-auto overscroll-contain border-b hairline-border bg-[var(--bg-primary)] p-5 sm:p-7 lg:border-r lg:border-b-0 lg:p-8"
                >
                  <div>
                    <p
                      data-reveal=""
                      className="font-editorial text-sm italic text-[var(--accent)]"
                    >
                      03 · Projects
                    </p>
                    <h2
                      data-reveal=""
                      className="mt-1 font-editorial text-3xl italic sm:text-4xl xl:text-5xl"
                    >
                      Top Repositories
                    </h2>

                    {topContributed && (
                      <a
                        data-stagger-row=""
                        href={topContributed.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 flex items-center justify-between gap-4 rounded-xl border hairline-border-strong bg-[var(--bg-elevated)] px-3.5 py-2.5 transition-colors hover:border-[var(--accent)]"
                      >
                        <div className="min-w-0">
                          <p className="font-editorial text-xs italic text-[var(--accent)]">
                            Most committed project · 2026
                          </p>
                          <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                            {topContributed.fullName}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            data-count-to={topContributed.commits2026}
                            className="font-editorial text-2xl italic leading-none text-[var(--accent)]"
                          >
                            {topContributed.commits2026.toLocaleString()}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            2026 commits
                          </p>
                        </div>
                      </a>
                    )}

                    {(profile.pullRequestsCount > 0 ||
                      profile.externalReposContributedCount > 0) && (
                      <div data-reveal="" className="mt-3 px-0.5">
                        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                          <span>
                            Own repos:{" "}
                            <strong
                              data-count-to={profile.ownPrsCount}
                              className="font-medium text-[var(--text-primary)]"
                            >
                              {profile.ownPrsCount}
                            </strong>{" "}
                            PRs
                          </span>
                          <span>
                            External OSS:{" "}
                            <strong
                              data-count-to={profile.externalPrsCount}
                              className="font-medium text-[var(--accent)]"
                            >
                              {profile.externalPrsCount}
                            </strong>{" "}
                            PRs
                            {profile.externalReposContributedCount > 0 ? (
                              <>
                                {" "}
                                ·{" "}
                                <span
                                  data-count-to={
                                    profile.externalReposContributedCount
                                  }
                                >
                                  {profile.externalReposContributedCount}
                                </span>{" "}
                                repos
                              </>
                            ) : (
                              ""
                            )}
                          </span>
                        </div>
                        <div className="mt-1.5 flex h-[2px] w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                          <div
                            data-bar-fill=""
                            className="h-full bg-[var(--text-primary)]/45"
                            style={{
                              width: `${
                                profile.pullRequestsCount > 0
                                  ? Math.round(
                                      (profile.ownPrsCount /
                                        profile.pullRequestsCount) *
                                        100
                                    )
                                  : 100
                              }%`,
                            }}
                          />
                          <div
                            data-bar-fill=""
                            className="h-full flex-1 bg-[var(--accent)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="my-3 divide-y divide-[var(--hairline)] border-y hairline-border">
                    {profile.topRepos.map((repo, idx) => {
                      const isSelected = idx === activeRepoIdx;
                      return (
                        <button
                          key={repo.name}
                          data-stagger-row=""
                          type="button"
                          onClick={() => setActiveRepoIdx(idx)}
                          className={`flex w-full items-center justify-between py-2.5 pr-2 text-left transition-all xl:py-3 ${
                            isSelected
                              ? "border-l-2 border-l-[var(--accent)] pl-4"
                              : "pl-1 opacity-65 hover:opacity-100"
                          }`}
                        >
                          <div className="flex min-w-0 items-baseline gap-4">
                            <span className="font-editorial text-xl italic text-[var(--accent)]">
                              {repo.trackNumber}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                {repo.name}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {repo.language}
                              </p>
                            </div>
                          </div>

                          <span
                            data-count-to={repo.stars}
                            data-count-prefix="★ "
                            className="shrink-0 text-xs text-[var(--text-muted)]"
                          >
                            ★ {repo.stars.toLocaleString()}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    data-reveal=""
                    className="flex items-center justify-between text-xs text-[var(--text-muted)]"
                  >
                    <span>
                      <span data-count-to={profile.publicRepos}>
                        {profile.publicRepos}
                      </span>{" "}
                      repos ·{" "}
                      <span data-count-to={profile.totalStars}>
                        {profile.totalStars.toLocaleString()}
                      </span>{" "}
                      stars
                    </span>
                    <button
                      type="button"
                      onClick={() => closeAndContinueTo(3)}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      Next: Stack →
                    </button>
                  </div>
                </div>

                <div
                  className="hidden min-h-0 flex-col items-center justify-center gap-4 overflow-y-auto overscroll-contain p-5 sm:p-7 lg:flex lg:p-8"
                >
                  {profile.topRepos[activeRepoIdx] && (
                    <div
                      ref={repoSpotlightRef}
                      data-float-media=""
                      className="flex w-full max-w-xl flex-col justify-between rounded-2xl border hairline-border-strong bg-[var(--bg-primary)] p-5 sm:p-6 xl:p-7"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                          <span className="font-editorial italic text-[var(--accent)]">
                            {profile.topRepos[activeRepoIdx].vibeTag}
                          </span>
                          <span>
                            Track {profile.topRepos[activeRepoIdx].trackNumber}
                          </span>
                        </div>

                        <div className="my-3.5 flex items-center gap-4 border-y hairline-border py-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1F150F] font-editorial text-lg italic text-[#E8C79B]">
                            {profile.topRepos[activeRepoIdx].trackNumber}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-[var(--text-muted)]">
                              {profile.topRepos[activeRepoIdx].language}
                            </p>
                            <h3 className="mt-0.5 truncate font-kinetic text-xl font-semibold tracking-tight sm:text-2xl">
                              {profile.topRepos[activeRepoIdx].name}
                            </h3>
                          </div>
                        </div>

                        <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
                          {profile.topRepos[activeRepoIdx].description}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t hairline-border pt-3">
                        <div className="flex items-center gap-5 text-xs text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                            <Star className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span
                              data-count-to={
                                profile.topRepos[activeRepoIdx].stars
                              }
                            >
                              {profile.topRepos[
                                activeRepoIdx
                              ].stars.toLocaleString()}
                            </span>{" "}
                            stars
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <GitFork className="h-3.5 w-3.5" />
                            <span
                              data-count-to={
                                profile.topRepos[activeRepoIdx].forks
                              }
                            >
                              {profile.topRepos[
                                activeRepoIdx
                              ].forks.toLocaleString()}
                            </span>{" "}
                            forks
                          </span>
                        </div>

                        <a
                          href={profile.topRepos[activeRepoIdx].url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1F150F] px-5 py-2 text-xs font-medium text-[#FAF7F2] transition-opacity hover:opacity-90"
                        >
                          <span>Inspect on GitHub</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  )}

                  {contributedProjects.length > 0 && (
                    <div
                      data-reveal=""
                      className="w-full max-w-xl rounded-2xl border hairline-border bg-[var(--bg-primary)] p-4 sm:p-5"
                    >
                      <div className="mb-2.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span className="font-medium text-[var(--text-primary)]">
                          2026 commit volume by project
                        </span>
                        <span className="font-editorial italic text-[var(--accent)]">
                          Top {contributedProjects.length} active
                        </span>
                      </div>
                      <div className="space-y-2">
                        {contributedProjects.slice(0, 4).map((proj, idx) => {
                          const maxProjCommits = Math.max(
                            1,
                            contributedProjects[0]?.commits2026 || 1
                          );
                          const pct = Math.max(
                            8,
                            Math.round((proj.commits2026 / maxProjCommits) * 100)
                          );
                          return (
                            <div
                              key={proj.fullName}
                              data-stagger-row=""
                              className="space-y-1"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <a
                                  href={proj.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="truncate font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                                >
                                  {idx === 0 ? "★ " : ""}
                                  {proj.fullName}
                                </a>
                                <span
                                  data-count-to={proj.commits2026}
                                  data-count-suffix=" commits"
                                  className="ml-3 shrink-0 font-editorial italic text-[var(--accent)]"
                                >
                                  {proj.commits2026.toLocaleString()} commits
                                </span>
                              </div>
                              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                                <div
                                  data-bar-fill=""
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor:
                                      idx === 0 ? "var(--accent)" : "#1F150F",
                                    opacity: idx === 0 ? 1 : 0.45,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SLIDE 04: AESTHETIC & DNA */}
            <div
              ref={(el) => {
                slideRefs.current[3] = el;
              }}
              className="absolute inset-0 overflow-y-auto overscroll-contain bg-[var(--bg-primary)] lg:overflow-hidden"
            >
              <div className="grid min-h-full lg:h-full lg:min-h-0 lg:grid-cols-[0.95fr_1.05fr]">
                <div
                  className="flex min-h-0 flex-col justify-between overflow-y-auto overscroll-contain border-b hairline-border bg-[var(--bg-primary)] p-5 sm:p-7 lg:border-r lg:border-b-0 lg:p-8"
                >
                  <div>
                    <p
                      data-reveal=""
                      className="font-editorial text-sm italic text-[var(--accent)]"
                    >
                      04 · Stack &amp; Style
                    </p>
                    <h2
                      data-reveal=""
                      className="mt-1 font-editorial text-3xl italic leading-[1.02] sm:text-4xl xl:text-[3.25rem]"
                    >
                      {profile.archetypeTitle}
                    </h2>
                  </div>

                  <blockquote
                    data-reveal=""
                    className="my-3 border-l-2 border-[var(--accent)] pl-4 font-editorial text-lg italic leading-snug text-[var(--text-primary)]/90 sm:text-xl xl:text-2xl"
                  >
                    &ldquo;{profile.archetypeQuote}&rdquo;
                  </blockquote>

                  <div className="space-y-2.5 pt-3">
                    <div
                      data-draw-rule=""
                      className="mb-2 h-[1px] w-full bg-[var(--hairline)]"
                    />
                    <p
                      data-reveal=""
                      className="text-xs font-medium text-[var(--text-muted)]"
                    >
                      Language composition
                    </p>
                    {profile.topLanguages.map((lang) => (
                      <div
                        key={lang.name}
                        data-stagger-row=""
                        className="space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{lang.name}</span>
                          <span
                            data-count-to={lang.percentage}
                            data-count-suffix="%"
                            className="text-[var(--text-muted)]"
                          >
                            {lang.percentage}%
                          </span>
                        </div>
                        <div className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                          <div
                            data-bar-fill=""
                            className="h-full"
                            style={{
                              width: `${lang.percentage}%`,
                              backgroundColor: lang.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="hidden min-h-0 items-center justify-center overflow-hidden bg-[var(--bg-elevated)] p-5 sm:p-8 lg:flex">
                  <div className="grid w-full max-w-[min(34rem,56dvh)] grid-cols-2 gap-5">
                    <div
                      data-float-media=""
                      className="overflow-hidden rounded-2xl"
                    >
                      <EditorialArtwork
                        slot={moodSlotA}
                        persona={persona}
                        aspectClass="aspect-[4/4.5]"
                        indexLabel="Lookbook · A"
                      />
                    </div>
                    <div
                      data-float-media=""
                      className="mt-6 overflow-hidden rounded-2xl"
                    >
                      <EditorialArtwork
                        slot={moodSlotB}
                        persona={persona}
                        aspectClass="aspect-[4/4.5]"
                        indexLabel="Lookbook · B"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SLIDE 05: FINAL PRESSING */}
            <div
              ref={(el) => {
                slideRefs.current[4] = el;
              }}
              className="absolute inset-0 flex items-center justify-center overflow-y-auto overscroll-contain bg-[var(--bg-elevated)] px-5 py-3 sm:px-8 sm:py-4"
            >
              <div className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl">
                <ExportCard profile={profile} persona={persona} />
              </div>
            </div>
          </div>

                        {/* ================================================================= */}
                        {/* PERSISTENT TRACKABLE BOTTOM RIBBON BAR WITH DANCING KITTY         */}
                        {/* ================================================================= */}
                        <footer className="relative z-40 flex h-12 shrink-0 items-center justify-between border-t hairline-border bg-[var(--bg-primary)] px-6 sm:px-10">
                          <button
                            type="button"
                            onClick={() =>
                              openChapter === 0
                                ? closeAndContinueTo(null)
                                : closeAndContinueTo(openChapter - 1)
                            }
                            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>{openChapter === 0 ? "Overview" : "Previous"}</span>
                          </button>

                          {/* Quiet Minimalist Hairline Progress Indicator */}
                          <div className="hidden items-center gap-4 sm:flex">
                            <div className="flex items-center gap-1.5">
                              {CHAPTER_NODES.map((node) => {
                                const isCurrent = node.index === openChapter;
                                const isCompleted = node.index < openChapter;
                                return (
                                  <button
                                    key={node.roman}
                                    type="button"
                                    onClick={() => {
                                      if (node.index !== openChapter) {
                                        closeAndContinueTo(node.index);
                                      }
                                    }}
                                    title={node.name}
                                    aria-label={node.name}
                                    className="group py-2 px-0.5"
                                  >
                                    <span
                                      className={`block rounded-full transition-all duration-300 ${isCurrent
                                        ? "h-[2px] w-7 bg-[var(--accent)]"
                                        : isCompleted
                                          ? "h-[1.5px] w-5 bg-[var(--text-primary)]/45 group-hover:bg-[var(--text-primary)]"
                                          : "h-[1.5px] w-5 bg-[var(--hairline-strong)] group-hover:bg-[var(--text-muted)]"
                                        }`}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                            <span className="font-editorial text-sm italic text-[var(--text-muted)]">
                              {CHAPTER_NODES[openChapter]?.name}
                            </span>
                          </div>

                          {openChapter < CHAPTER_NODES.length - 1 ? (
                            <button
                              type="button"
                              onClick={() => closeAndContinueTo(openChapter + 1)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] transition-opacity hover:opacity-80"
                            >
                              <span>Next: {CHAPTER_NODES[openChapter + 1].name}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => closeAndContinueTo(null)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] transition-opacity hover:opacity-80"
                            >
                              <span>Overview</span>
                            </button>
                          )}
                        </footer>
                      </div>
                    </div>
      )}
                  </div>
                  );
}
