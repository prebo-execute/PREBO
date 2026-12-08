import React from 'react';

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  iconTrailing?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Material Design 3 Button Component
 * Heights: 40dp (with 48dp minimum touch target)
 * Radius: Full (9999px)
 * Typography: Label Large
 * State Layer: integrated hover, focus, pressed
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'filled',
  icon,
  iconTrailing,
  children,
  className = '',
  disabled,
  ...props
}) => {
  let variantClasses = '';
  switch (variant) {
    case 'filled':
      variantClasses = disabled
        ? 'bg-on-surface/[0.12] text-on-surface/[0.38] cursor-not-allowed shadow-none'
        : 'bg-primary text-on-primary hover:shadow-sm active:shadow-none';
      break;
    case 'tonal':
      variantClasses = disabled
        ? 'bg-on-surface/[0.12] text-on-surface/[0.38] cursor-not-allowed shadow-none'
        : 'bg-secondary-container text-on-secondary-container hover:shadow-sm active:shadow-none';
      break;
    case 'outlined':
      variantClasses = disabled
        ? 'border border-on-surface/[0.12] text-on-surface/[0.38] bg-transparent cursor-not-allowed'
        : 'border border-outline text-primary bg-transparent hover:bg-primary/[0.08] active:bg-primary/[0.12]';
      break;
    case 'text':
      variantClasses = disabled
        ? 'text-on-surface/[0.38] bg-transparent cursor-not-allowed'
        : 'text-primary bg-transparent hover:bg-primary/[0.08] active:bg-primary/[0.12]';
      break;
  }

  return (
    <button
      disabled={disabled}
      className={`relative inline-flex items-center justify-center gap-2 h-10 px-6 rounded-full m3-label-large transition-colors duration-200 state-layer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary select-none ${variantClasses} ${className}`}
      {...props}
    >
      {icon && <span className="inline-flex items-center justify-center -ml-1">{icon}</span>}
      <span className="truncate">{children}</span>
      {iconTrailing && <span className="inline-flex items-center justify-center -mr-1">{iconTrailing}</span>}
    </button>
  );
};
