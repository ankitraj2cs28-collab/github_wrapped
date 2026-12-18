"use client";

import React from "react";

interface BrandLogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function BrandLogo({
  size = 26,
  withWordmark = false,
  className = "",
}: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1" y="1" width="30" height="30" rx="8.5" fill="#1F150F" />
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="8"
          stroke="#E8C79B"
          strokeOpacity="0.25"
          strokeWidth="1"
        />
        <path
          d="M6.5 21.5C9.5 21.5 10.6 15.8 11.7 10.4L14.6 13.1C15.5 12.8 16.5 12.8 17.4 13.1L20.3 10.4C21.4 15.8 22.5 21.5 25.5 21.5"
          stroke="#FAF7F2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="19.5" r="2.2" fill="#E8C79B" />
      </svg>

      {withWordmark && (
        <span className="font-editorial text-xl italic leading-none text-[var(--text-primary)]">
          GitHub Wrapped
        </span>
      )}
    </span>
  );
}
