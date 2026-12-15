import type React from "react";

/**
 * Plato's loading mark: a spoon that turns one full circle on its plate, melts into a fork,
 * turns again, and melts back into a spoon. The handle is shared; only the head changes, and the
 * colour slides from the spoon's to the fork's with it. Drawn as inline SVG and moved with the
 * `fsl-*` keyframes in globals.css; with reduced motion it rests as a still spoon.
 */
export function ForkSpoonLoader({
  size = 48,
  color = "currentColor",
  accentColor = "#a3e635",
  label = "Loading",
  className = "",
}: {
  /** Width and height in pixels. */
  size?: number;
  /** The fork's colour (and the plate's rim). */
  color?: string;
  /** The spoon's colour. */
  accentColor?: string;
  /** Read out by screen readers. Pass an empty string when nearby text already says it. */
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`fsl shrink-0 overflow-visible ${className}`}
      style={{ "--fsl-fork": color, "--fsl-spoon": accentColor } as React.CSSProperties}
    >
      <circle className="fsl-plate" cx="32" cy="32" r="30" fill="none" strokeWidth="2" />
      <g className="fsl-turn">
        <g className="fsl-spoon-head">
          <ellipse cx="32" cy="15.5" rx="6.6" ry="9.2" />
        </g>
        <g className="fsl-fork-head">
          <path
            d="M26.5 7v9.5M32 7v9.5M37.5 7v9.5M26.5 15c0 6.2 2.4 9 5.5 9s5.5-2.8 5.5-9"
            fill="none"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path className="fsl-handle" d="M32 23.5V57" fill="none" strokeWidth="3.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
