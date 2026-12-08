import React from 'react';

export type CardVariant = 'filled' | 'outlined' | 'elevated';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Material Design 3 Card Component
 * Radius: Medium (12dp)
 * Padding: 16dp (standard)
 * Elevation: Tonal first (no heavy drop shadows)
 */
export const Card: React.FC<CardProps> = ({
  variant = 'outlined',
  interactive = false,
  className = '',
  children,
  ...props
}) => {
  let variantClasses = '';
  switch (variant) {
    case 'filled':
      variantClasses = 'bg-surface-container-low border-transparent';
      break;
    case 'elevated':
      variantClasses = 'bg-surface-container-low m3-elevation-1 border-transparent';
      break;
    case 'outlined':
    default:
      variantClasses = 'bg-surface border border-outline-variant';
      break;
  }

  const interactiveClasses = interactive
    ? 'cursor-pointer state-layer hover:bg-surface-container-high transition-colors duration-200'
    : '';

  return (
    <div
      className={`rounded-[12px] p-4 text-on-surface transition-all duration-200 ${variantClasses} ${interactiveClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
