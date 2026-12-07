import { CognexaLogo } from './CognexaLogo';
import './CognexaLogo.css';

export interface CognexaLoaderProps {
  size?: number | string;
  label?: string;
  variant?: 'default' | 'ai' | 'fullscreen';
  className?: string;
}

/**
 * Accessible loading indicator built on CognexaLogo.
 */
export function CognexaLoader({
  size = 48,
  label = 'Loading',
  variant = 'default',
  className = '',
}: CognexaLoaderProps) {
  const variantClass =
    variant === 'fullscreen'
      ? 'cognexa-loader--fullscreen'
      : variant === 'ai'
        ? 'cognexa-loader--ai'
        : '';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`cognexa-loader ${variantClass} ${className}`.trim()}
    >
      <CognexaLogo size={size} animated variant="loading" label={label} />
      <span className="cognexa-loader__label" aria-hidden="true">
        {label}
      </span>
      <span className="cognexa-sr-only">{label}</span>
    </div>
  );
}
