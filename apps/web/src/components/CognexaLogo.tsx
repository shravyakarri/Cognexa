import { useId } from 'react';
import './CognexaLogo.css';

export interface CognexaLogoProps {
  size?: number | string;
  animated?: boolean;
  variant?: 'brand' | 'loading';
  className?: string;
  label?: string;
}

/**
 * Reusable geometric open-right "C" emblem for Cognexa with Arctic Aurora gradient.
 */
export function CognexaLogo({
  size = 40,
  animated = true,
  variant = 'brand',
  className = '',
  label = 'Cognexa',
}: CognexaLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradientId = `cognexa-aurora-${uid}`;
  const isAnimated = animated || variant === 'loading';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={`cognexa-logo ${isAnimated ? 'cognexa-logo--animated' : ''} ${className}`.trim()}
    >
      <defs>
        <linearGradient id={gradientId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--color-action-primary)" />
          <stop offset="55%" stopColor="var(--color-ai-accent)" />
          <stop offset="100%" stopColor="var(--color-progress-accent)" />
        </linearGradient>
      </defs>

      {/* Geometric open-right C arc */}
      <path
        className="cognexa-logo__arc"
        d="M46 17.5A20 20 0 1 0 46 46.5"
        stroke={`url(#${gradientId})`}
        strokeWidth="7.5"
        strokeLinecap="round"
      />

      {/* Subtle AI core node */}
      <circle
        className="cognexa-logo__node"
        cx="48"
        cy="32"
        r="4.5"
        fill="var(--color-ai-accent)"
      />
    </svg>
  );
}
