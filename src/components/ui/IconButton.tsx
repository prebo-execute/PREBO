import React from 'react';

export type IconButtonVariant = 'standard' | 'filled' | 'tonal' | 'outlined';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: IconButtonVariant;
  selected?: boolean;
  'aria-label': string;
  tooltip?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Material Design 3 Icon Button Component
 * Size: 40dp visible with 48dp minimum touch target
 * Radius: Full (9999px)
 * Variants: Standard, Filled, Tonal, Outlined (with toggle selected states)
 */
export const IconButton: React.FC<IconButtonProps> = ({
  variant = 'standard',
  selected = false,
  'aria-label': ariaLabel,
  tooltip,
  className = '',
  disabled,
  children,
  ...props
}) => {
  let variantClasses = '';
  if (selected) {
    switch (variant) {
      case 'filled':
        variantClasses = disabled
          ? 'bg-on-surface/[0.12] text-on-surface/[0.38]'
          : 'bg-primary text-on-primary';
        break;
      case 'tonal':
        variantClasses = disabled
          ? 'bg-on-surface/[0.12] text-on-surface/[0.38]'
          : 'bg-secondary-container text-on-secondary-container';
        break;
      case 'outlined':
        variantClasses = disabled
          ? 'bg-on-surface/[0.12] text-on-surface/[0.38]'
          : 'bg-inverse-surface text-inverse-on-surface';
        break;
      case 'standard':
      default:
        variantClasses = disabled
          ? 'text-on-surface/[0.38]'
          : 'text-primary bg-primary/[0.08]';
        break;
    }
  } else {
    switch (variant) {
      case 'filled':
        variantClasses = disabled
          ? 'bg-on-surface/[0.12] text-on-surface/[0.38]'
          : 'bg-surface-container-highest text-primary hover:bg-surface-container-highest/80';
        break;
      case 'tonal':
        variantClasses = disabled
          ? 'bg-on-surface/[0.12] text-on-surface/[0.38]'
          : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-high/80';
        break;
      case 'outlined':
        variantClasses = disabled
          ? 'border border-on-surface/[0.12] text-on-surface/[0.38]'
          : 'border border-outline text-on-surface-variant hover:bg-on-surface-variant/[0.08]';
        break;
      case 'standard':
      default:
        variantClasses = disabled
          ? 'text-on-surface/[0.38]'
          : 'text-on-surface-variant hover:bg-on-surface-variant/[0.08] active:bg-on-surface-variant/[0.12]';
        break;
    }
  }

  return (
    <button
      aria-label={ariaLabel}
      title={tooltip || ariaLabel}
      disabled={disabled}
      className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors duration-200 state-layer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary select-none ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
