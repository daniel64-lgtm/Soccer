import { useId } from "react";

interface IconProps {
  size?: number;
  className?: string;
}

export function BayernLogo({
  size = 48,
  stars = false,
  className,
}: IconProps & { stars?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const clipId = `fcb-clip-${uid}`;
  const patId = `fcb-pat-${uid}`;
  const topArcId = `fcb-top-${uid}`;
  const botArcId = `fcb-bot-${uid}`;

  // 5 championship stars arranged in a gentle arc above the crest
  const starPts = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.42;
      pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
    }
    return pts.join(" ");
  };

  return (
    <svg
      width={size}
      height={stars ? Math.round(size * 1.18) : size}
      viewBox={stars ? "0 -18 100 118" : "0 0 100 100"}
      className={className}
      aria-label="FC Bayern München Logo"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="29" />
        </clipPath>
        <pattern
          id={patId}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-28) skewX(18)"
        >
          <rect width="14" height="14" fill="#ffffff" />
          <rect width="7" height="7" fill="#0066B2" />
          <rect x="7" y="7" width="7" height="7" fill="#0066B2" />
        </pattern>
        <path id={topArcId} d="M 12,50 A 38,38 0 1,1 88,50" />
        <path id={botArcId} d="M 10.5,52 A 39.5,39.5 0 0,0 89.5,52" />
      </defs>

      {stars && (
        <g fill="#FFC531" stroke="#6b4a00" strokeWidth="0.6">
          <polygon points={starPts(24, -4, 4.3)} />
          <polygon points={starPts(37, -10, 4.4)} />
          <polygon points={starPts(50, -12.5, 4.8)} />
          <polygon points={starPts(63, -10, 4.4)} />
          <polygon points={starPts(76, -4, 4.3)} />
        </g>
      )}

      {/* Outer rings */}
      <circle cx="50" cy="50" r="49" fill="#0066B2" />
      <circle cx="50" cy="50" r="47.2" fill="#ffffff" />
      <circle cx="50" cy="50" r="45.2" fill="#DC052D" />

      {/* Curved club typography */}
      <text
        fill="#ffffff"
        fontSize="10.2"
        fontWeight="800"
        fontFamily="'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
        letterSpacing="1.15"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          FC BAYERN
        </textPath>
      </text>
      <text
        fill="#ffffff"
        fontSize="9.8"
        fontWeight="800"
        fontFamily="'Chakra Petch', 'Arial Narrow', Arial, sans-serif"
        letterSpacing="1.2"
      >
        <textPath href={`#${botArcId}`} startOffset="50%" textAnchor="middle">
          MÜNCHEN
        </textPath>
      </text>

      {/* Inner separator ring + Bavarian lozenge field */}
      <circle cx="50" cy="50" r="30.8" fill="#ffffff" />
      <circle cx="50" cy="50" r="29" fill={`url(#${patId})`} clipPath={`url(#${clipId})`} />
      <circle cx="50" cy="50" r="29" fill="none" stroke="#0066B2" strokeWidth="1.2" />
      {/* Subtle glossy broadcast sheen */}
      <path
        d="M 14,34 A 44,44 0 0,1 86,34 A 52,32 0 0,1 14,34 Z"
        fill="rgba(255,255,255,0.12)"
        pointerEvents="none"
      />
    </svg>
  );
}

export function BallIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="13.5" fill="currentColor" opacity="0.18" />
      <circle cx="16" cy="16" r="13.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path
        d="M16 10.2l5 3.6-1.9 5.9h-6.2l-1.9-5.9zM16 10.2V4.6M21 13.8l5.4-1.7M19.1 19.7l3.3 4.6M12.9 19.7l-3.3 4.6M11 13.8L5.6 12.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PauseIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="5" y="4" width="5" height="16" fill="currentColor" />
      <rect x="14" y="4" width="5" height="16" fill="currentColor" />
    </svg>
  );
}

export function PlayIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M6 3.5l15 8.5-15 8.5z" fill="currentColor" />
    </svg>
  );
}

export function SoundOnIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M4 9v6h4l6 5V4L8 9H4z" fill="currentColor" />
      <path d="M17 8.5a5 5 0 010 7M19.5 6a9 9 0 010 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SoundOffIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M4 9v6h4l6 5V4L8 9H4z" fill="currentColor" />
      <path d="M17 9l5 6M22 9l-5 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function BoltIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5z" fill="currentColor" />
    </svg>
  );
}

export function BootIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M3 5v9c0 1.1.9 2 2 2h2l1.2 2.4c.3.7 1 1.1 1.8 1.1h9c1.1 0 2-.9 2-2v-2.3c0-.8-.5-1.5-1.2-1.8l-5.3-2.1c-.6-.2-1-.8-1-1.4V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2z"
        fill="currentColor"
      />
      <circle cx="8" cy="8" r="1.3" fill="#0a1631" />
    </svg>
  );
}

export function TrophyIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M6 3h12v2h3v3c0 2.5-2 4.5-4.4 4.9A6 6 0 0113 16v2h3.5v3h-9v-3H11v-2a6 6 0 01-3.6-3.1C5 12.5 3 10.5 3 8V5h3V3zm-1 4v1c0 1.2.8 2.3 1.9 2.7A9 9 0 016 8V7H5zm14 0h-1v1c0 .9-.1 1.8-.4 2.6A3 3 0 0019 8V7z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TargetIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M8 4l9 8-9 8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RestartIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 4a8 8 0 108 8h-2.5a5.5 5.5 0 11-1.6-3.9L13 11h7V4l-2.6 2.6A8 8 0 0012 4z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HomeIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 3l9 8h-3v9h-4.5v-6h-3v6H6v-9H3z" fill="currentColor" />
    </svg>
  );
}
