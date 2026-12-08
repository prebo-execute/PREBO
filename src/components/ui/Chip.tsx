import React from 'react';

export type ChipVariant = 'assist' | 'filter' | 'suggestion' | 'input';

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ChipVariant;
  selected?: boolean;
  icon?: React.ReactNode;
  iconTrailing?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Material Design 3 Chip Component
 * Height: 32dp
 * Radius: Small (8dp)
 * Typography: Label Large
 */
export const Chip: React.FC<ChipProps> = ({
  variant = 'assist',
  selected = false,
  icon,
  iconTrailing,
  children,
  className = '',
  disabled,
  ...props
}) => {
  let chipClasses = '';

  if (selected) {
    chipClasses = disabled
      ? 'bg-on-surface/[0.12] text-on-surface/[0.38]'
      : 'bg-secondary-container text-on-secondary-container border-transparent shadow-none';
  } else {
    chipClasses = disabled
      ? 'border border-on-surface/[0.12] text-on-surface/[0.38] bg-transparent'
      : 'border border-outline-variant text-on-surface-variant bg-surface hover:bg-on-surface-variant/[0.08] active:bg-on-surface-variant/[0.12]';
  }

  return (
    <button
      disabled={disabled}
      className={`relative inline-flex items-center justify-center gap-2 h-8 px-3 rounded-[8px] m3-label-large transition-colors duration-150 state-layer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary select-none cursor-pointer flex-shrink-0 whitespace-nowrap disabled:cursor-not-allowed ${chipClasses} ${className}`}
      {...props}
    >
      {icon && <span className="inline-flex items-center justify-center -ml-0.5 text-current">{icon}</span>}
      <span className="truncate">{children}</span>
      {iconTrailing && <span className="inline-flex items-center justify-center -mr-0.5 text-current">{iconTrailing}</span>}
    </button>
  );
};
