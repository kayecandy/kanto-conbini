import React from 'react';

export interface TapsilogPanIconProps {
  size?: number;
  className?: string;
  ariaLabel?: string;
}

export default function TapsilogPanIcon({
  size = 72,
  className = '',
  ariaLabel = 'Preparing your order',
}: TapsilogPanIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`tapsilog-pan-svg ${className}`.trim()}
    >
      {/* Cast-Iron Pan & Handle (rendered behind ingredients) */}
      <g className="tapsilog-pan-group">
        {/* Handle */}
        <path
          d="M84 72 L108 66 C111 65.2 113 67 112.5 69.5 C112 71.5 110 72.5 108 73 L85 78 Z"
          fill="#3E3532"
          stroke="#221C1A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="106.5" cy="69.5" r="1.6" fill="#C94F1D" />

        {/* Pan Outer Body */}
        <path
          d="M20 71 C20 88, 30 96, 54 96 C78 96, 88 88, 88 71 Z"
          fill="#3B3230"
          stroke="#221C1A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Pan Interior Rim */}
        <ellipse
          cx="54"
          cy="71"
          rx="34"
          ry="7.5"
          fill="#4E4340"
          stroke="#221C1A"
          strokeWidth="2"
        />
        {/* Inner Highlight */}
        <path
          d="M28 82 C34 89, 44 92, 54 92"
          stroke="#6A5C58"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* Flying Food Contents (rendered on top of pan interior) */}
      <g className="tapsilog-food-rice">
        <circle cx="38" cy="68" r="2.2" fill="#FFF7E6" />
        <circle cx="46" cy="64" r="2" fill="#FFF7E6" />
        <circle cx="62" cy="68" r="2.2" fill="#FFF7E6" />
        <circle cx="71" cy="66" r="2" fill="#FFE6B8" />
        <circle cx="52" cy="70" r="2" fill="#FFF7E6" />
      </g>

      <g className="tapsilog-food-beef-1">
        <rect
          x="33"
          y="60"
          width="14"
          height="7"
          rx="3.5"
          fill="#6B3A23"
          stroke="#2E201B"
          strokeWidth="1.5"
        />
      </g>

      <g className="tapsilog-food-beef-2">
        <rect
          x="61"
          y="60"
          width="13"
          height="6.5"
          rx="3.2"
          fill="#7A4226"
          stroke="#2E201B"
          strokeWidth="1.5"
        />
      </g>

      {/* Sunny-Side-Up Egg */}
      <g className="tapsilog-food-egg">
        <path
          d="M42 66 C41 59, 48 56, 55 57 C62 56, 68 60, 67 67 C66 72, 58 74, 53 73 C46 73, 42 71, 42 66 Z"
          fill="#FFFDF9"
          stroke="#2E201B"
          strokeWidth="1.6"
        />
        <circle cx="54" cy="64.5" r="5.5" fill="#FFB020" />
        <circle cx="52.2" cy="62.8" r="1.5" fill="#FFE599" />
      </g>

      {/* Front Pan Rim Edge (frames front of skillet without covering food) */}
      <g className="tapsilog-pan-group">
        <path
          d="M20 71 A34 7.5 0 0 0 88 71"
          fill="none"
          stroke="#221C1A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Rising Steam */}
      <g stroke="#FFF3DF" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path className="tapsilog-steam-1" d="M40 38 C36 30, 44 26, 40 18" />
        <path className="tapsilog-steam-2" d="M56 34 C52 25, 60 21, 56 12" />
        <path className="tapsilog-steam-3" d="M72 38 C68 30, 76 26, 72 18" />
      </g>

      {/* Sparkles */}
      <path
        className="tapsilog-sparkle-1"
        d="M26 32 L28.2 37.8 L34 40 L28.2 42.2 L26 48 L23.8 42.2 L18 40 L23.8 37.8 Z"
        fill="#FFD447"
      />
      <path
        className="tapsilog-sparkle-2"
        d="M90 30 L91.8 34.2 L96 36 L91.8 37.8 L90 42 L88.2 37.8 L84 36 L88.2 34.2 Z"
        fill="#FFD447"
      />
    </svg>
  );
}
