import React from 'react';

interface LinearProgressProps {
  value?: number; // 0 to 1 or 0 to 100
  indeterminate?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * Material Design 3 Linear Progress Indicator
 * Track height: 4dp
 * Track color: surface-container-highest
 * Indicator: primary
 */
export const LinearProgress: React.FC<LinearProgressProps> = ({
  value = 0,
  indeterminate = false,
  className = '',
  'aria-label': ariaLabel = 'Loading progress',
}) => {
  const normalizedValue = value > 1 ? Math.min(100, Math.max(0, value)) : Math.min(100, Math.max(0, value * 100));

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={indeterminate ? undefined : Math.round(normalizedValue)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`relative w-full h-1 bg-surface-container-highest rounded-full overflow-hidden ${className}`}
    >
      {indeterminate ? (
        <div className="absolute inset-y-0 bg-primary w-1/3 rounded-full animate-pulse" />
      ) : (
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${normalizedValue}%` }}
        />
      )}
    </div>
  );
};
