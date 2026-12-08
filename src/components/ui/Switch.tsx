import React from 'react';
import { Icon } from './Icon';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  'aria-label'?: string;
  id?: string;
  className?: string;
}

/**
 * Material Design 3 Switch Component
 * Dimensions: 52x32dp track, 24dp thumb (16dp when unselected, expands on select with check icon)
 */
export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
  id,
  className = '',
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      id={id}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex items-center h-8 w-[52px] rounded-full transition-colors duration-200 state-layer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        checked
          ? disabled
            ? 'bg-on-surface/[0.12]'
            : 'bg-primary'
          : disabled
          ? 'bg-surface-container-highest border border-on-surface/[0.12]'
          : 'bg-surface-container-highest border-2 border-outline'
      } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <span
        className={`inline-flex items-center justify-center rounded-full transition-all duration-200 ${
          checked
            ? 'translate-x-[24px] w-6 h-6 bg-on-primary text-primary shadow-sm'
            : 'translate-x-[4px] w-4 h-4 bg-outline text-transparent'
        } ${disabled ? 'bg-on-surface/[0.38]' : ''}`}
      >
        {checked && <Icon name="check" size={14} className="stroke-2" />}
      </span>
    </button>
  );
};
