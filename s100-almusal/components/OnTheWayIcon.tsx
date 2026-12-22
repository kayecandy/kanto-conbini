import React from 'react';

export interface OnTheWayIconProps {
  size?: number;
  className?: string;
  ariaLabel?: string;
}

export default function OnTheWayIcon({
  size = 72,
  className = '',
  ariaLabel = 'Order on the way',
}: OnTheWayIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`on-the-way-svg ${className}`.trim()}
    >
      {/* Speed Wind Streaks */}
      <g stroke="#FFF3DF" strokeWidth="2.4" strokeLinecap="round">
        <line className="otw-wind-1" x1="12" y1="42" x2="29" y2="42" />
        <line className="otw-wind-2" x1="8" y1="54" x2="23" y2="54" />
        <line className="otw-wind-3" x1="14" y1="66" x2="26" y2="66" />
      </g>

      {/* Scrolling Road Track */}
      <g className="otw-road" stroke="#FFF3DF" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round">
        <line x1="14" y1="96" x2="34" y2="96" />
        <line x1="46" y1="96" x2="68" y2="96" />
        <line x1="80" y1="96" x2="104" y2="96" />
      </g>

      {/* Scooter & Insulated Food Box */}
      <g className="otw-scooter">
        {/* Headlight Warm Beam */}
        <path
          d="M93 52 L114 45 L114 61 L93 57 Z"
          fill="#FFE599"
          opacity="0.38"
        />

        {/* Rear Thermal Sinag Delivery Box */}
        <rect
          x="26"
          y="39"
          width="28"
          height="24"
          rx="5"
          fill="#FFFDF9"
          stroke="#221C1A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect
          x="26"
          y="39"
          width="28"
          height="7"
          rx="3"
          fill="#FFB020"
          stroke="#221C1A"
          strokeWidth="2"
        />
        {/* Sun Emblem on Box */}
        <circle cx="40" cy="54.5" r="4.2" fill="#D85422" />
        <circle cx="40" cy="54.5" r="1.9" fill="#FFD447" />

        {/* Rear Rack */}
        <line
          x1="28"
          y1="65"
          x2="52"
          y2="65"
          stroke="#221C1A"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Scooter Seat */}
        <path
          d="M52 60 H68 C70.5 60 72 61.8 72 64 V66 H51 V62 C51 60.8 51.5 60 52 60 Z"
          fill="#3B3230"
          stroke="#221C1A"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Scooter Main Body */}
        <path
          d="M32 67 H56 C61 67 65 71 67 76 H77 L82 54 C82.5 51.5 84.5 50 87 50 H91 C93.5 50 95 52 94.5 54.5 L90 79 C89.5 81.5 87.5 83 85 83 H36 C32.5 83 30 80.5 30 77 V70 C30 68.3 30.8 67 32 67 Z"
          fill="#FFD447"
          stroke="#221C1A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Accent Stripe on Body */}
        <path
          d="M37 74 H58"
          stroke="#C94F1D"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Handlebar & Mirror */}
        <path
          d="M84 50 L80 41 H73"
          stroke="#221C1A"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="92"
          cy="54"
          r="3.2"
          fill="#FFFDF9"
          stroke="#221C1A"
          strokeWidth="1.8"
        />

        {/* Rear Wheel */}
        <g className="otw-wheel-rear">
          <circle
            cx="42"
            cy="84"
            r="10"
            fill="#3B3230"
            stroke="#221C1A"
            strokeWidth="2.2"
          />
          <circle cx="42" cy="84" r="4.6" fill="#FFF7E6" stroke="#221C1A" strokeWidth="1.5" />
          <line x1="42" y1="79.5" x2="42" y2="88.5" stroke="#221C1A" strokeWidth="1.4" />
          <line x1="37.5" y1="84" x2="46.5" y2="84" stroke="#221C1A" strokeWidth="1.4" />
        </g>

        {/* Front Wheel */}
        <g className="otw-wheel-front">
          <circle
            cx="88"
            cy="84"
            r="10"
            fill="#3B3230"
            stroke="#221C1A"
            strokeWidth="2.2"
          />
          <circle cx="88" cy="84" r="4.6" fill="#FFF7E6" stroke="#221C1A" strokeWidth="1.5" />
          <line x1="88" y1="79.5" x2="88" y2="88.5" stroke="#221C1A" strokeWidth="1.4" />
          <line x1="83.5" y1="84" x2="92.5" y2="84" stroke="#221C1A" strokeWidth="1.4" />
        </g>
      </g>
    </svg>
  );
}
