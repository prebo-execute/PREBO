import React, { useEffect, useRef } from 'react';
import { Icon } from './Icon';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  'aria-describedby'?: string;
  className?: string;
}

/**
 * Material Design 3 Dialog Component
 * Radius: Extra Large (28dp)
 * Surface: surface-container-high (fully opaque, no glassmorphism)
 * Backdrop: Scrim with Esc key listening and body scroll lock
 */
export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  icon,
  children,
  actions,
  'aria-describedby': ariaDescribedBy,
  className = '',
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    // Focus inside dialog
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable && focusable.length > 0) {
      focusable[0].focus();
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="m3-dialog-title"
      aria-describedby={ariaDescribedBy}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Scrim Backdrop */}
      <div
        className="fixed inset-0 bg-scrim/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog Surface: Opaque surface-container-high, 28dp radius, m3-elevation-3 */}
      <div
        ref={dialogRef}
        className={`relative z-10 w-full max-w-lg rounded-[28dp] bg-surface-container-high text-on-surface p-6 sm:p-8 m3-elevation-3 transition-all duration-300 flex flex-col gap-4 ${className}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {icon && <span className="text-primary">{icon}</span>}
            <h2 id="m3-dialog-title" className="m3-headline-small text-on-surface">
              {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-on-surface/[0.08] transition-colors focus-visible:outline-3 focus-visible:outline-primary"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="m3-body-medium text-on-surface-variant overflow-y-auto max-h-[60vh] py-2">
          {children}
        </div>

        {/* Actions */}
        {actions && (
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-outline-variant/50">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
