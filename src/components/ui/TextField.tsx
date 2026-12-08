import React from 'react';
import { Icon } from './Icon';

interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  supportingText?: string;
  className?: string;
}

/**
 * Material Design 3 Outlined Text Field
 * Radius: Extra Small (4dp)
 * Height: 56dp
 * Typography: Body Large input, Label Medium label
 * Supporting / Error Text: Error role with error icon
 */
export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  (
    {
      label,
      error,
      leadingIcon,
      trailingIcon,
      supportingText,
      className = '',
      disabled,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? `m3-input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className={`flex flex-col gap-1 w-full ${className}`}>
        {label && (
          <label
            htmlFor={inputId}
            className={`m3-label-medium transition-colors ${
              error
                ? 'text-error font-medium'
                : disabled
                ? 'text-on-surface/[0.38]'
                : 'text-on-surface-variant'
            }`}
          >
            {label}
          </label>
        )}

        <div
          className={`relative flex items-center h-14 px-4 rounded-[4px] border transition-colors bg-surface ${
            error
              ? 'border-error ring-1 ring-error'
              : disabled
              ? 'border-on-surface/[0.12] bg-on-surface/[0.04]'
              : 'border-outline hover:border-on-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
          }`}
        >
          {leadingIcon && (
            <span className="mr-3 text-on-surface-variant flex items-center justify-center">
              {leadingIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            className={`w-full bg-transparent m3-body-large text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none disabled:text-on-surface/[0.38]`}
            {...props}
          />

          {trailingIcon && (
            <span className="ml-3 text-on-surface-variant flex items-center justify-center">
              {trailingIcon}
            </span>
          )}
        </div>

        {error ? (
          <div className="flex items-center gap-1.5 px-1 mt-0.5 text-error m3-body-small">
            <Icon name="error" size={14} filled className="text-error" />
            <span>{error}</span>
          </div>
        ) : supportingText ? (
          <div className="px-1 mt-0.5 text-on-surface-variant m3-body-small">
            {supportingText}
          </div>
        ) : null}
      </div>
    );
  }
);

TextField.displayName = 'TextField';
