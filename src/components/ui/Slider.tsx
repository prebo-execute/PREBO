import React from 'react';

interface SliderProps {
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
  'aria-label'?: string;
  className?: string;
}

/**
 * Material Design 3 Slider Component
 * Track height: 4dp
 * Active indicator / thumb: 20dp circle with value label
 */
export const Slider: React.FC<SliderProps> = ({
  min = 1,
  max = 10,
  step = 1,
  value,
  onChange,
  disabled = false,
  'aria-label': ariaLabel = 'Importance threshold',
  className = '',
}) => {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className={`relative flex items-center w-full h-10 select-none ${className}`}>
      {/* Visual Track Container */}
      <div className="relative w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
        {/* Active Track */}
        <div
          className={`h-full ${disabled ? 'bg-on-surface/[0.38]' : 'bg-primary'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Actual Range Input for keyboard and accessibility */}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />

      {/* Thumb handle with M3 styling */}
      <div
        className={`pointer-events-none absolute w-5 h-5 rounded-full flex items-center justify-center -translate-x-1/2 transition-transform shadow-sm ${
          disabled ? 'bg-on-surface/[0.38]' : 'bg-primary text-on-primary'
        }`}
        style={{ left: `${percentage}%` }}
      >
        <div className="w-1.5 h-1.5 rounded-full bg-surface" />
      </div>
    </div>
  );
};
