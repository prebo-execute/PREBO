import React from 'react';

interface SnackbarProps {
  open: boolean;
  message: string;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Material Design 3 Snackbar Component
 * Surface: inverse-surface
 * Text: inverse-on-surface
 * Radius: Extra Small (4dp)
 * Elevation: Level 3 shadow
 */
export const Snackbar: React.FC<SnackbarProps> = ({
  open,
  message,
  actionText,
  onAction,
  className = '',
}) => {
  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 min-w-[320px] max-w-[560px] h-12 px-4 rounded-[4px] bg-inverse-surface text-inverse-on-surface flex items-center justify-between gap-4 m3-elevation-3 transition-transform duration-300 ${className}`}
    >
      <span className="m3-body-medium truncate">{message}</span>
      {actionText && (
        <button
          onClick={onAction}
          className="m3-label-large font-semibold text-inverse-primary hover:underline px-2 py-1 rounded focus-visible:outline-2 focus-visible:outline-inverse-primary"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};
