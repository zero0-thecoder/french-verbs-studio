import React, { useState } from 'react';

export const LOGO_SRC = '/assets/aistudio/FrancoFlow_round_logo_2x_a4b6387d.png';

export function FrancoFlowSeal({ className = 'w-10 h-10', alt = 'Franco Flow Institut de Français' }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-full border-2 border-royal bg-cream flex items-center justify-center text-royal font-display font-bold text-xs shrink-0`}
        aria-label={alt}
      >
        FF
      </div>
    );
  }

  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} rounded-full object-contain shrink-0`}
    />
  );
}

export function CrimsonWave({ className = 'w-20 h-3', strokeWidth = 3.2 }) {
  return (
    <svg
      viewBox="0 0 120 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3 10C15 2 27 2 39 10C51 18 63 18 75 10C87 2 99 2 117 10"
        stroke="#D61F34"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}
