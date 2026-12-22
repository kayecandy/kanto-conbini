import React from 'react';

export interface DeliveredIconProps {
  size?: number;
  className?: string;
  ariaLabel?: string;
}

export default function DeliveredIcon({
  size = 72,
  className = '',
  ariaLabel = 'Order delivered',
}: DeliveredIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`delivered-icon-svg ${className}`.trim()}
    >
      {/* Celebratory Sparkles */}
      <path
        className="delivered-sparkle-1"
        d="M23 34 L25.2 39.8 L31 42 L25.2 44.2 L23 50 L20.8 44.2 L15 42 L20.8 39.8 Z"
        fill="#FFD447"
      />
      <path
        className="delivered-sparkle-2"
        d="M95 24 L96.8 28.2 L101 30 L96.8 31.8 L95 36 L93.2 31.8 L89 30 L93.2 28.2 Z"
        fill="#FFD447"
      />
      <circle className="delivered-confetti-1" cx="34" cy="24" r="2.6" fill="#FFE599" />
      <circle className="delivered-confetti-2" cx="84" cy="20" r="2.2" fill="#86EFAC" />

      {/* Warm Aroma Steam Wisps */}
      <g stroke="#FFF3DF" strokeWidth="2.3" strokeLinecap="round" fill="none">
        <path className="delivered-steam-1" d="M50 32 C47 25, 53 21, 50 14" />
        <path className="delivered-steam-2" d="M66 30 C63 23, 69 19, 66 12" />
      </g>

      {/* Takeout Breakfast Bag Group */}
      <g className="delivered-bag">
        {/* Soft Ground Shadow */}
        <ellipse cx="58" cy="98" rx="30" ry="5" fill="#221C1A" opacity="0.22" />

        {/* Paper Bag Handles */}
        <path
          d="M46 46 C46 34, 70 34, 70 46"
          stroke="#6B3A23"
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M46 46 C46 34, 70 34, 70 46"
          stroke="#221C1A"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.45"
        />

        {/* Kraft Bag Body */}
        <path
          d="M32 46 H84 L88 92 C88.3 95 86 97 83 97 H33 C30 97 27.7 95 28 92 L32 46 Z"
          fill="#F5C98E"
          stroke="#221C1A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Bag Side Fold Shading */}
        <path
          d="M78 46 L84 46 L88 92 C88.3 95 86 97 83 97 H75 L78 46 Z"
          fill="#E2A965"
        />

        {/* Folded Top Flap */}
        <path
          d="M31 46 H85 L83 56 H33 L31 46 Z"
          fill="#FCE0B6"
          stroke="#221C1A"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Sinag Brand Seal Sticker */}
        <circle
          cx="56"
          cy="74"
          r="11.5"
          fill="#FFFDF9"
          stroke="#221C1A"
          strokeWidth="1.8"
        />
        <circle cx="56" cy="74" r="6.5" fill="#FFB020" />
        <circle cx="56" cy="74" r="3" fill="#D85422" />
      </g>

      {/* Popping Delivered Check Badge */}
      <g className="delivered-check-badge">
        <circle
          cx="86"
          cy="56"
          r="15"
          fill="#22C55E"
          stroke="#221C1A"
          strokeWidth="2.2"
        />
        <circle
          cx="86"
          cy="56"
          r="11"
          fill="none"
          stroke="#86EFAC"
          strokeWidth="1.4"
          opacity="0.7"
        />
        <path
          d="M80 56.2 L84.2 60.5 L92.5 51.8"
          stroke="#FFFDF9"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
