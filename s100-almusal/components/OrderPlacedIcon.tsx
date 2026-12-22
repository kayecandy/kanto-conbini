import React from 'react';

export interface OrderPlacedIconProps {
  size?: number;
  className?: string;
  ariaLabel?: string;
}

export default function OrderPlacedIcon({
  size = 72,
  className = '',
  ariaLabel = 'Order placed',
}: OrderPlacedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`order-placed-svg ${className}`.trim()}
    >
      {/* Sparkles */}
      <path
        className="order-placed-sparkle-1"
        d="M22 30 L24.2 35.8 L30 38 L24.2 40.2 L22 46 L19.8 40.2 L14 38 L19.8 35.8 Z"
        fill="#FFD447"
      />
      <path
        className="order-placed-sparkle-2"
        d="M96 24 L97.8 28.2 L102 30 L97.8 31.8 L96 36 L94.2 31.8 L90 30 L94.2 28.2 Z"
        fill="#FFD447"
      />

      {/* Order Ticket Group */}
      <g className="order-placed-ticket">
        {/* Soft Ticket Shadow */}
        <rect
          x="33"
          y="25"
          width="54"
          height="72"
          rx="9"
          fill="#221C1A"
          opacity="0.18"
        />

        {/* Ticket Paper Body with Scalloped Bottom */}
        <path
          d="M31 28 C31 23 35 19 40 19 H80 C85 19 89 23 89 28 V91 L83 86.5 L77 91 L71 86.5 L65 91 L59 86.5 L53 91 L47 86.5 L41 91 L35 86.5 L31 91 Z"
          fill="#FFFDF9"
          stroke="#221C1A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Top Header Accent Bar */}
        <path
          d="M32 28 C32 23.6 35.6 20 40 20 H80 C84.4 20 88 23.6 88 28 V33 H32 V28 Z"
          fill="#FFB020"
        />
        <line
          x1="31"
          y1="33"
          x2="89"
          y2="33"
          stroke="#221C1A"
          strokeWidth="2"
        />

        {/* Little Sun Dot on Header */}
        <circle cx="43" cy="26.5" r="2.6" fill="#FFFDF9" />
        <rect x="50" y="24.5" width="24" height="4" rx="2" fill="#6B3A23" />

        {/* Animated Receipt Lines */}
        <g className="order-placed-line-1">
          <circle cx="42" cy="45" r="2.2" fill="#D85422" />
          <rect x="49" y="42.8" width="29" height="4.2" rx="2.1" fill="#4E4340" />
        </g>
        <g className="order-placed-line-2">
          <circle cx="42" cy="57" r="2.2" fill="#FFB020" />
          <rect x="49" y="54.8" width="23" height="4.2" rx="2.1" fill="#6A5C58" />
        </g>
        <g className="order-placed-line-3">
          <circle cx="42" cy="69" r="2.2" fill="#D85422" />
          <rect x="49" y="66.8" width="18" height="4.2" rx="2.1" fill="#8C7B75" />
        </g>

        {/* Bottom Dotted Divider */}
        <line
          x1="40"
          y1="78.5"
          x2="68"
          y2="78.5"
          stroke="#D6C3A8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="3 4"
        />
      </g>

      {/* Popping Confirmation Check Seal */}
      <g className="order-placed-badge">
        <circle
          cx="84"
          cy="78"
          r="16"
          fill="#22C55E"
          stroke="#221C1A"
          strokeWidth="2.2"
        />
        <circle
          cx="84"
          cy="78"
          r="12"
          fill="none"
          stroke="#86EFAC"
          strokeWidth="1.4"
          opacity="0.7"
        />
        <path
          d="M77.5 78.2 L82 82.8 L91 73.5"
          stroke="#FFFDF9"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
