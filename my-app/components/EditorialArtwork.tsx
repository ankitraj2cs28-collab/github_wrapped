"use client";

import React, { useState } from "react";
import { MediaSlot, PersonaMode } from "@/types/wrapped";

interface EditorialArtworkProps {
  slot: MediaSlot;
  persona: PersonaMode;
  aspectClass?: string;
  className?: string;
  indexLabel?: string;
}

function isVideoAsset(url: string | null): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url);
}

export function EditorialArtwork({
  slot,
  persona,
  aspectClass = "aspect-[3/4]",
  className = "",
  indexLabel,
}: EditorialArtworkProps) {
  const [mediaError, setMediaError] = useState(false);
  const showCustomMedia = Boolean(slot.imageUrl && !mediaError);
  const isVideo = isVideoAsset(slot.imageUrl);
  const isGirl = persona === "girl";

  return (
    <div className={`group relative ${aspectClass} ${className}`}>
      <div className="relative h-full w-full overflow-hidden rounded-2xl border hairline-border bg-[var(--bg-elevated)]">
        {showCustomMedia ? (
          isVideo ? (
            <video
              src={slot.imageUrl!}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setMediaError(true)}
              className="parallax-media h-[112%] w-full -translate-y-[6%] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={slot.imageUrl!}
              alt={slot.label}
              onError={() => setMediaError(true)}
              className="parallax-media h-[112%] w-full -translate-y-[6%] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          )
        ) : (
          <div className="flex h-full w-full flex-col justify-between p-6">
            <span className="font-editorial text-sm italic text-[var(--text-muted)]">
              {isGirl ? "Muse" : "Atelier"}
            </span>
            <span className="font-editorial text-4xl italic text-[var(--text-primary)]">
              2026
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {slot.caption}
            </span>
          </div>
        )}
      </div>

      {indexLabel && (
        <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="font-editorial italic">{indexLabel}</span>
          <span>{slot.label}</span>
        </div>
      )}
    </div>
  );
}
