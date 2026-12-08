import React from 'react';
import { Icon } from './ui/Icon';

export type MarketTrendDirection = 'up' | 'down' | 'neutral';

export function getMarketTrend(story: {
  category?: string;
  sentiment?: string;
  title?: string;
  summary?: string;
  why_it_matters?: string;
}): MarketTrendDirection | null {
  if (story.category !== 'markets') {
    return null;
  }

  const text = `${story.title || ''} ${story.summary || ''} ${story.why_it_matters || ''}`.toLowerCase();

  const upKeywords = [
    'gain', 'gains', 'rises', 'rally', 'climbing', 'surging', 'surge', 'growth',
    'jumps', 'soars', 'high', 'rebound', 'bullish', 'profit', 'uptick', 'boost',
    'beat', 'expands', 'superfast', 'upward', 'advance', 'inflow', 'recovery',
    'positive', 'outperform', 'weapon'
  ];

  const downKeywords = [
    'drop', 'drops', 'slumps', 'falls', 'decline', 'declines', 'debt', 'rate hike',
    'hike', 'inflation', 'cuts', 'loss', 'warning', 'deficit', 'sink', 'crash',
    'bearish', 'plunge', 'weakness', 'recession', 'downward', 'struggle', 'destitute',
    'divorce', 'risk', 'negative', 'underperform'
  ];

  let upScore = 0;
  let downScore = 0;

  for (const word of upKeywords) {
    if (text.includes(word)) upScore++;
  }
  for (const word of downKeywords) {
    if (text.includes(word)) downScore++;
  }

  if (story.sentiment === 'positive') upScore += 2;
  if (story.sentiment === 'negative') downScore += 2;

  if (upScore > downScore) return 'up';
  if (downScore > upScore) return 'down';
  return 'neutral';
}

interface MarketTrendIndicatorProps {
  story: {
    category?: string;
    sentiment?: string;
    title?: string;
    summary?: string;
    why_it_matters?: string;
  };
  compact?: boolean;
  className?: string;
}

/**
 * Simple Material Design 3 Up/Down trend indicator next to market news items
 * highlights significant shifts at a glance.
 */
export const MarketTrendIndicator: React.FC<MarketTrendIndicatorProps> = ({
  story,
  compact = false,
  className = '',
}) => {
  const trend = getMarketTrend(story);

  if (!trend) {
    return null;
  }

  if (trend === 'up') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded-full border px-2 py-0.5 m3-label-small select-none bg-secondary-container/90 text-on-secondary-container border-outline-variant/40 ${className}`}
        title="Significant upward market shift"
        data-testid="market-trend-indicator"
        data-trend="up"
        aria-label="Market trend: upward shift"
      >
        <Icon name="trending_up" size={compact ? 12 : 14} className="text-secondary" />
        <span>{compact ? 'Up' : 'Shift Up'}</span>
      </span>
    );
  }

  if (trend === 'down') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded-full border px-2 py-0.5 m3-label-small select-none bg-error-container/80 text-on-error-container border-outline-variant/40 ${className}`}
        title="Significant downward market shift"
        data-testid="market-trend-indicator"
        data-trend="down"
        aria-label="Market trend: downward shift"
      >
        <Icon name="trending_down" size={compact ? 12 : 14} className="text-error" />
        <span>{compact ? 'Down' : 'Shift Down'}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold rounded-full border px-2 py-0.5 m3-label-small select-none bg-surface-container-high text-on-surface-variant border-outline-variant/40 ${className}`}
      title="Neutral / balanced market shift"
      data-testid="market-trend-indicator"
      data-trend="neutral"
      aria-label="Market trend: neutral shift"
    >
      <Icon name="trending_flat" size={compact ? 12 : 14} className="text-on-surface-variant" />
      <span>{compact ? 'Flat' : 'Neutral'}</span>
    </span>
  );
};
