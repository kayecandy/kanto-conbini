import React, { useId } from 'react';

export interface StoreClosedIconProps {
  size?: number;
  className?: string;
  ariaLabel?: string;
}

export default function StoreClosedIcon({
  size = 152,
  className = '',
  ariaLabel = 'Store is currently closed',
}: StoreClosedIconProps) {
  const uid = useId().replace(/:/g, '');
  const moonGradId = `sc-moon-${uid}`;
  const capGradId = `sc-cap-${uid}`;
  const awningRedId = `sc-awning-red-${uid}`;
  const awningCreamId = `sc-awning-cream-${uid}`;
  const signGradId = `sc-sign-${uid}`;

  return (
    <svg
      width={size}
      height={Math.round(size * (348 / 308))}
      viewBox="104 68 308 348"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      className={`store-closed-svg ${className}`.trim()}
    >
      <defs>
        <linearGradient id={moonGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE885" />
          <stop offset="60%" stopColor="#FFD147" />
          <stop offset="100%" stopColor="#F5A623" />
        </linearGradient>

        <linearGradient id={capGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E86241" />
          <stop offset="100%" stopColor="#C23D1E" />
        </linearGradient>

        <linearGradient id={awningRedId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#CD5B32" />
          <stop offset="100%" stopColor="#A54019" />
        </linearGradient>

        <linearGradient id={awningCreamId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF8EC" />
          <stop offset="100%" stopColor="#EAD9C2" />
        </linearGradient>

        <linearGradient id={signGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B55E2E" />
          <stop offset="100%" stopColor="#843B16" />
        </linearGradient>
      </defs>

      {/* Stars & Sparkles */}
      <g>
        <path
          className="sc-star-1"
          fill="#FFD147"
          d="M135 138 L138 147 L147 150 L138 153 L135 162 L132 153 L123 150 L132 147 Z"
        />
        <circle className="sc-star-1" cx="120" cy="180" r="2" fill="#FFD147" />
        <path
          className="sc-star-3"
          fill="#FFD147"
          d="M165 198 L167 203 L172 205 L167 207 L165 212 L163 207 L158 205 L163 203 Z"
        />
        <path
          className="sc-star-4"
          fill="#FFD147"
          d="M355 130 L358 137 L365 140 L358 143 L355 150 L352 143 L345 140 L352 137 Z"
        />
        <path
          className="sc-star-2"
          fill="#FFD147"
          d="M385 178 L388 187 L397 190 L388 193 L385 202 L382 193 L373 190 L382 187 Z"
        />
        <circle className="sc-star-2" cx="370" cy="120" r="2" fill="#FFD147" />
        <circle className="sc-star-3" cx="150" cy="125" r="2.5" fill="#FFD147" />
      </g>

      {/* Sleeping Moon */}
      <g className="sc-moon-group">
        <path
          fill={`url(#${moonGradId})`}
          stroke="#512A12"
          strokeWidth="5"
          strokeLinejoin="round"
          d="M 235 90 C 185 95, 175 145, 185 185 C 195 225, 230 245, 275 235 C 310 227, 320 205, 320 200 C 320 198, 318 198, 315 200 C 270 220, 230 195, 222 155 C 215 120, 235 95, 235 90 Z"
        />
        <path
          d="M 225 155 C 228 160, 236 160, 239 155"
          fill="none"
          stroke="#512A12"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M 240 172 C 243 176, 250 176, 253 171"
          fill="none"
          stroke="#512A12"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="225" cy="167" rx="6" ry="4" fill="#F28B55" opacity="0.65" />
        <circle cx="210" cy="178" r="1.5" fill="#E08B34" />
        <circle cx="250" cy="205" r="2" fill="#E08B34" />
        <circle cx="270" cy="215" r="1.5" fill="#E08B34" />

        {/* Nightcap */}
        <path
          className="sc-cap-pom"
          fill={`url(#${capGradId})`}
          stroke="#512A12"
          strokeWidth="5"
          strokeLinejoin="round"
          d="M 233 92 C 220 85, 205 85, 190 92 C 172 100, 168 115, 175 130 C 178 135, 182 135, 185 130 C 192 118, 200 112, 212 110 C 222 108, 232 110, 243 104 Z"
        />
        <path
          fill="#FFF9F2"
          stroke="#512A12"
          strokeWidth="4.5"
          strokeLinejoin="round"
          d="M 220 106 C 215 96, 232 90, 240 98 C 248 94, 252 104, 243 108 C 238 110, 225 114, 220 106 Z"
        />
        <circle
          className="sc-cap-pom"
          cx="170"
          cy="132"
          r="9"
          fill="#FFF9F2"
          stroke="#512A12"
          strokeWidth="4"
        />
      </g>

      {/* Animated ZZZ */}
      <g
        fill="#FFD147"
        stroke="#512A12"
        strokeWidth="2.5"
        strokeLinejoin="round"
        fontFamily="Arial, sans-serif"
        fontWeight="900"
      >
        <text className="sc-zzz-1" x="282" y="142" fontSize="20">
          Z
        </text>
        <text className="sc-zzz-2" x="306" y="128" fontSize="24">
          Z
        </text>
        <text className="sc-zzz-3" x="332" y="112" fontSize="30">
          Z
        </text>
      </g>

      {/* Closed Shop */}
      <g>
        <rect
          x="120"
          y="390"
          width="272"
          height="15"
          rx="5"
          fill="#995831"
          stroke="#512A12"
          strokeWidth="4.5"
        />
        <line
          x1="125"
          y1="397"
          x2="387"
          y2="397"
          stroke="#512A12"
          strokeWidth="2"
          strokeDasharray="8, 6"
        />

        <rect
          x="135"
          y="295"
          width="242"
          height="95"
          rx="3"
          fill="#F7EFE0"
          stroke="#512A12"
          strokeWidth="5"
        />

        <rect
          x="145"
          y="365"
          width="16"
          height="7"
          rx="1"
          fill="#EADCC4"
          stroke="#512A12"
          strokeWidth="2"
        />
        <rect
          x="155"
          y="375"
          width="14"
          height="7"
          rx="1"
          fill="#EADCC4"
          stroke="#512A12"
          strokeWidth="2"
        />
        <rect
          x="345"
          y="365"
          width="16"
          height="7"
          rx="1"
          fill="#EADCC4"
          stroke="#512A12"
          strokeWidth="2"
        />
        <rect
          x="335"
          y="375"
          width="14"
          height="7"
          rx="1"
          fill="#EADCC4"
          stroke="#512A12"
          strokeWidth="2"
        />

        {/* Left Window */}
        <g>
          <rect
            x="150"
            y="302"
            width="52"
            height="54"
            rx="2"
            fill="#844B27"
            stroke="#512A12"
            strokeWidth="4.5"
          />
          <rect x="154" y="306" width="44" height="46" fill="#A86134" />
          <line x1="154" y1="313" x2="198" y2="313" stroke="#512A12" strokeWidth="2.5" />
          <line x1="154" y1="321" x2="198" y2="321" stroke="#512A12" strokeWidth="2.5" />
          <line x1="154" y1="329" x2="198" y2="329" stroke="#512A12" strokeWidth="2.5" />
          <line x1="154" y1="337" x2="198" y2="337" stroke="#512A12" strokeWidth="2.5" />
          <line x1="154" y1="345" x2="198" y2="345" stroke="#512A12" strokeWidth="2.5" />
          <rect
            x="147"
            y="354"
            width="58"
            height="6"
            rx="1.5"
            fill="#6B3718"
            stroke="#512A12"
            strokeWidth="3"
          />
        </g>

        {/* Right Window */}
        <g>
          <rect
            x="310"
            y="302"
            width="52"
            height="54"
            rx="2"
            fill="#844B27"
            stroke="#512A12"
            strokeWidth="4.5"
          />
          <rect x="314" y="306" width="44" height="46" fill="#A86134" />
          <line x1="314" y1="313" x2="358" y2="313" stroke="#512A12" strokeWidth="2.5" />
          <line x1="314" y1="321" x2="358" y2="321" stroke="#512A12" strokeWidth="2.5" />
          <line x1="314" y1="329" x2="358" y2="329" stroke="#512A12" strokeWidth="2.5" />
          <line x1="314" y1="337" x2="358" y2="337" stroke="#512A12" strokeWidth="2.5" />
          <line x1="314" y1="345" x2="358" y2="345" stroke="#512A12" strokeWidth="2.5" />
          <rect
            x="307"
            y="354"
            width="58"
            height="6"
            rx="1.5"
            fill="#6B3718"
            stroke="#512A12"
            strokeWidth="3"
          />
        </g>

        {/* Front Door */}
        <g>
          <rect
            x="232"
            y="305"
            width="48"
            height="85"
            rx="2"
            fill="#753C1B"
            stroke="#512A12"
            strokeWidth="4.5"
          />
          <rect
            x="239"
            y="312"
            width="34"
            height="30"
            fill="#3A2820"
            stroke="#512A12"
            strokeWidth="3"
          />
          <polygon points="243,315 255,315 245,338 241,338" fill="#59443B" />
          <rect
            x="239"
            y="348"
            width="34"
            height="36"
            fill="#5C2E14"
            stroke="#512A12"
            strokeWidth="3"
          />
          <circle
            cx="237"
            cy="350"
            r="3"
            fill="#E8A825"
            stroke="#512A12"
            strokeWidth="2"
          />
          <rect
            x="260"
            y="350"
            width="11"
            height="12"
            rx="2"
            fill="#F0B52B"
            stroke="#512A12"
            strokeWidth="2"
          />
          <path
            d="M 262 350 C 262 346, 269 346, 269 350"
            fill="none"
            stroke="#512A12"
            strokeWidth="2"
          />
        </g>

        {/* Striped Awning */}
        <g>
          <rect
            x="122"
            y="240"
            width="268"
            height="12"
            rx="3"
            fill="#84451F"
            stroke="#512A12"
            strokeWidth="4.5"
          />
          <path
            d="M 124 250 L 148 250 L 144 288 C 144 295, 124 295, 124 288 Z"
            fill={`url(#${awningCreamId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 148 250 L 180 250 L 176 288 C 176 295, 144 295, 144 288 Z"
            fill={`url(#${awningRedId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 180 250 L 212 250 L 210 288 C 210 295, 176 295, 176 288 Z"
            fill={`url(#${awningCreamId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 212 250 L 244 250 L 243 288 C 243 295, 210 295, 210 288 Z"
            fill={`url(#${awningRedId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 244 250 L 274 250 L 273 288 C 273 295, 243 295, 243 288 Z"
            fill={`url(#${awningCreamId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 274 250 L 306 250 L 305 288 C 305 295, 273 295, 273 288 Z"
            fill={`url(#${awningRedId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 306 250 L 338 250 L 336 288 C 336 295, 305 295, 305 288 Z"
            fill={`url(#${awningCreamId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 338 250 L 368 250 L 365 288 C 365 295, 336 295, 336 288 Z"
            fill={`url(#${awningRedId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M 368 250 L 388 250 L 386 288 C 386 295, 365 295, 365 288 Z"
            fill={`url(#${awningCreamId})`}
            stroke="#512A12"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </g>

        {/* Swinging Closed Sign */}
        <g className="sc-sign-group">
          <line x1="228" y1="294" x2="228" y2="310" stroke="#512A12" strokeWidth="3.5" />
          <circle cx="228" cy="296" r="3" fill="none" stroke="#512A12" strokeWidth="2.5" />
          <circle cx="228" cy="304" r="3" fill="none" stroke="#512A12" strokeWidth="2.5" />
          <line x1="284" y1="294" x2="284" y2="310" stroke="#512A12" strokeWidth="3.5" />
          <circle cx="284" cy="296" r="3" fill="none" stroke="#512A12" strokeWidth="2.5" />
          <circle cx="284" cy="304" r="3" fill="none" stroke="#512A12" strokeWidth="2.5" />

          <rect
            x="210"
            y="306"
            width="92"
            height="28"
            rx="5"
            fill={`url(#${signGradId})`}
            stroke="#512A12"
            strokeWidth="4"
          />
          <rect
            x="214"
            y="310"
            width="84"
            height="20"
            rx="3"
            fill="none"
            stroke="#D3753E"
            strokeWidth="1.5"
            opacity="0.6"
          />
          <text
            x="256"
            y="326"
            fontFamily="'Arial Black', sans-serif"
            fontSize="14"
            fontWeight="900"
            fill="#FFF2DE"
            stroke="#512A12"
            strokeWidth="2"
            strokeLinejoin="round"
            textAnchor="middle"
            letterSpacing="1"
          >
            CLOSED
          </text>
        </g>
      </g>
    </svg>
  );
}
