import React from 'react';
import { Icon } from './Icon';

export interface ImportanceBadgeProps {
  score: number;
  className?: string;
}

/**
 * Importance Badge mapped directly to Section 3 M3 semantic table:
 * Score 9-10: Filled primary (bg-primary text-on-primary)
 * Score 7-8: primary-container (bg-primary-container text-on-primary-container)
 * Score 4-6: surface-container-high (bg-surface-container-high text-on-surface)
 * Score 1-3: outlined label (border border-outline-variant text-on-surface-variant)
 */
export const ImportanceBadge: React.FC<ImportanceBadgeProps> = ({ score, className = '' }) => {
  let styleClasses = '';
  if (score >= 9) {
    styleClasses = 'bg-primary text-on-primary font-bold';
  } else if (score >= 7) {
    styleClasses = 'bg-primary-container text-on-primary-container font-semibold';
  } else if (score >= 4) {
    styleClasses = 'bg-surface-container-high text-on-surface font-medium border border-outline-variant/40';
  } else {
    styleClasses = 'border border-outline-variant text-on-surface-variant font-normal bg-surface';
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] m3-label-small uppercase tracking-wider select-none ${styleClasses} ${className}`}
      data-testid="importance-badge"
    >
      <span>Score</span>
      <span className="font-bold">{score}/10</span>
    </span>
  );
};

export interface OpportunityBadgeProps {
  label?: string;
  className?: string;
}

/**
 * Opportunity treatment: tertiary-container with warm desaturated amber/ochre role
 */
export const OpportunityBadge: React.FC<OpportunityBadgeProps> = ({
  label = 'Opportunity',
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[8px] bg-tertiary-container text-on-tertiary-container m3-label-small font-medium tracking-wide select-none ${className}`}
    >
      <Icon name="bolt" size={12} className="text-on-tertiary-container" />
      <span>{label}</span>
    </span>
  );
};

export interface StatusBadgeProps {
  status: 'sent' | 'pending' | 'failed' | 'retry' | 'skipped' | 'success';
  label?: string;
  className?: string;
}

/**
 * Semantic status mapping with icons:
 * Sent / success: secondary-container with check icon
 * Pending / retry: surface-container-highest with schedule icon
 * Failed / skipped: error-container with error icon
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, className = '' }) => {
  switch (status) {
    case 'sent':
    case 'success':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] bg-secondary-container text-on-secondary-container m3-label-small font-medium ${className}`}
        >
          <Icon name="check_circle" size={14} filled />
          <span>{label || 'Sent'}</span>
        </span>
      );
    case 'pending':
    case 'retry':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] bg-surface-container-highest text-on-surface-variant m3-label-small font-medium ${className}`}
        >
          <Icon name="schedule" size={14} />
          <span>{label || 'Pending'}</span>
        </span>
      );
    case 'failed':
    case 'skipped':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] bg-error-container text-on-error-container m3-label-small font-medium ${className}`}
        >
          <Icon name="error" size={14} filled />
          <span>{label || 'Failed'}</span>
        </span>
      );
  }
};
