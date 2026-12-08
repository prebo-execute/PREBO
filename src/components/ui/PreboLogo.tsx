import React from 'react';

interface PreboLogoProps {
  size?: number;
  showText?: boolean;
  textClassName?: string;
  className?: string;
  tagline?: string;
  forceDark?: boolean;
}

/**
 * Prebo Trendline Breakout Icon
 * High-precision vector reproduction of the uploaded brand asset:
 * - Hexagon 1: Base node (white on dark, deep ink on light)
 * - Line 1: Base connecting segment
 * - Hexagon 2: Chartreuse peak node
 * - Line 2: Chartreuse segment dipping to valley node
 * - Hexagon 3: Chartreuse valley node
 * - Breakout Arrow: Steep Chartreuse upward breakout arrow with sharp arrowhead
 */
export const PreboLogoIcon: React.FC<{ size?: number; className?: string; forceDark?: boolean }> = ({
  size = 24,
  className = '',
  forceDark = false,
}) => {
  const baseColor = forceDark ? '#FFFFFF' : 'var(--prebo-logo-wordmark, #FFFFFF)';
  const accentColor = forceDark ? '#C4E875' : 'var(--prebo-logo-accent, #C4E875)';

  return (
    <svg
      width={size * (49 / 35)}
      height={size}
      viewBox="2.5 2 49 35"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Segment 1: Connecting line from Hex 1 to Hex 2 */}
      <line
        x1="9"
        y1="31"
        x2="23"
        y2="17"
        stroke={baseColor}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Segment 2: Chartreuse connecting line from Hex 2 to Hex 3 */}
      <line
        x1="23"
        y1="17"
        x2="35"
        y2="24"
        stroke={accentColor}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Segment 3: Chartreuse Breakout Arrow Shaft */}
      <line
        x1="35"
        y1="24"
        x2="47"
        y2="8"
        stroke={accentColor}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Hexagon 1 (Base Node) */}
      <polygon
        points="15.5,31 12.25,36.6 5.75,36.6 2.5,31 5.75,25.4 12.25,25.4"
        fill={baseColor}
      />

      {/* Hexagon 2 (Chartreuse Peak Node) */}
      <polygon
        points="29.5,17 26.25,22.6 19.75,22.6 16.5,17 19.75,11.4 26.25,11.4"
        fill={accentColor}
      />

      {/* Hexagon 3 (Chartreuse Valley Node) */}
      <polygon
        points="41.5,24 38.25,29.6 31.75,29.6 28.5,24 31.75,18.4 38.25,18.4"
        fill={accentColor}
      />

      {/* Arrowhead (Chartreuse Breakout Arrow) */}
      <polygon
        points="51,3 37,5 42,10 45,13 51,18"
        fill={accentColor}
      />
    </svg>
  );
};

/**
 * Prebo Unified Brandmark Logo
 * Matches the uploaded brand asset where the grow symbol and the wordmark 'prebo'
 * are locked together with an exact 1px visual gap.
 */
export const PreboLogo: React.FC<PreboLogoProps> = ({
  size = 24,
  showText = true,
  className = '',
  tagline,
  forceDark = false,
}) => {
  if (!showText) {
    return <PreboLogoIcon size={size} className={className} forceDark={forceDark} />;
  }

  const baseColor = forceDark ? '#FFFFFF' : 'var(--prebo-logo-wordmark, #FFFFFF)';
  const accentColor = forceDark ? '#C4E875' : 'var(--prebo-logo-accent, #C4E875)';

  // Unified lockup vector: Height is scaled by size prop (default 24px)
  // Arrowhead ends at x=51. Wordmark 'p' stem starts at x=52.5 (exact 1px spacing)
  const scale = size / 26;
  const totalWidth = 126 * scale;

  return (
    <div className={`inline-flex items-center ${className}`}>
      <svg
        width={totalWidth}
        height={size}
        viewBox="2.5 1 124 35"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0 select-none block"
        aria-label="prebo"
        role="img"
      >
        <title>prebo</title>

        {/* Grow Symbol: Trendline Nodes & Breakout Arrow */}
        <line
          x1="9"
          y1="31"
          x2="23"
          y2="17"
          stroke={baseColor}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1="23"
          y1="17"
          x2="35"
          y2="24"
          stroke={accentColor}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1="35"
          y1="24"
          x2="47"
          y2="8"
          stroke={accentColor}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Hexagon 1 (Base node) */}
        <polygon
          points="15.5,31 12.25,36.6 5.75,36.6 2.5,31 5.75,25.4 12.25,25.4"
          fill={baseColor}
        />

        {/* Hexagon 2 (Chartreuse peak node) */}
        <polygon
          points="29.5,17 26.25,22.6 19.75,22.6 16.5,17 19.75,11.4 26.25,11.4"
          fill={accentColor}
        />

        {/* Hexagon 3 (Chartreuse valley node) */}
        <polygon
          points="41.5,24 38.25,29.6 31.75,29.6 28.5,24 31.75,18.4 38.25,18.4"
          fill={accentColor}
        />

        {/* Breakout Arrow Head: Right tip terminates at x=51, y=3 */}
        <polygon
          points="51,3 37,5 42,10 45,13 51,18"
          fill={accentColor}
        />

        {/* Wordmark 'prebo': Positioned at x=52.5 (creating an exact 1px visible gap from arrow tip at x=51) */}
        <text
          x="52.5"
          y="27"
          fill={baseColor}
          fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif"
          fontSize="26"
          fontWeight="800"
          letterSpacing="-0.04em"
        >
          prebo
        </text>
      </svg>

      {/* Accessible screen reader title */}
      <span className="sr-only">prebo</span>

      {tagline && (
        <span className="hidden md:inline-block font-mono text-[10px] uppercase tracking-widest text-on-surface-variant border-l border-outline-variant pl-2 sm:pl-2.5 ml-2">
          {tagline}
        </span>
      )}
    </div>
  );
};
