import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { StoryCluster } from '../types';
import { Icon } from './ui/Icon';

export interface StoryTrendPoint {
  date: string;
  timestamp: number;
  sentiment: number; // -100 to +100
  priceIndex: number; // base 100 or scaled currency
  volume: number;
}

// Deterministic seed generator for reproducible and coherent charts per story
export function generateStoryTrendData(story: StoryCluster): {
  data: StoryTrendPoint[];
  metrics: {
    startPrice: number;
    endPrice: number;
    pctChange: number;
    currentSentiment: number;
    peakSentiment: number;
    volatility: 'Low' | 'Moderate' | 'High';
    isUp: boolean;
  };
} {
  // Simple hash from story.id
  let hash = 0;
  for (let i = 0; i < story.id.length; i++) {
    hash = (hash << 5) - hash + story.id.charCodeAt(i);
    hash |= 0;
  }
  const pseudoRand = (seedOffset: number) => {
    const x = Math.sin(hash + seedOffset) * 10000;
    return x - Math.floor(x);
  };

  const isPositive = story.sentiment === 'positive';
  const isNegative = story.sentiment === 'negative';
  const baseDrift = isPositive ? 1.4 : isNegative ? -1.4 : 0.1;
  const isMarket = story.category === 'markets';

  const basePrice = isMarket ? 120 + Math.floor(pseudoRand(1) * 80) : 100;
  const data: StoryTrendPoint[] = [];

  const now = new Date(story.published_at || Date.now());
  const pointsCount = 7;
  let currentPrice = basePrice;
  let currentSent = isPositive ? 20 : isNegative ? -20 : 0;

  for (let i = pointsCount - 1; i >= 0; i--) {
    const pointDate = new Date(now.getTime() - i * 24 * 3600 * 1000);
    const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : pointDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    // Step variation
    const noise = (pseudoRand(i * 3 + 2) - 0.5) * 2;
    const step = baseDrift + noise * (story.importance / 5);

    currentPrice = Math.max(10, Number((currentPrice * (1 + step * 0.015)).toFixed(2)));

    // Sentiment shift: starts near neutral, accelerates toward event
    const progress = (pointsCount - 1 - i) / (pointsCount - 1);
    const targetSentiment = isPositive ? 65 + pseudoRand(i) * 25 : isNegative ? -65 - pseudoRand(i) * 25 : (pseudoRand(i) - 0.5) * 30;
    currentSent = Math.round(targetSentiment * progress + noise * 10);
    currentSent = Math.max(-100, Math.min(100, currentSent));

    data.push({
      date: dayLabel,
      timestamp: pointDate.getTime(),
      sentiment: currentSent,
      priceIndex: currentPrice,
      volume: Math.round(200 + pseudoRand(i * 7) * 800),
    });
  }

  const startPrice = data[0].priceIndex;
  const endPrice = data[data.length - 1].priceIndex;
  const pctChange = Number((((endPrice - startPrice) / startPrice) * 100).toFixed(1));
  const currentSentiment = data[data.length - 1].sentiment;
  const peakSentiment = Math.max(...data.map(d => Math.abs(d.sentiment)));
  const volatility = Math.abs(pctChange) > 6 || story.importance >= 8 ? 'High' : Math.abs(pctChange) > 2 ? 'Moderate' : 'Low';

  return {
    data,
    metrics: {
      startPrice,
      endPrice,
      pctChange,
      currentSentiment,
      peakSentiment,
      volatility,
      isUp: pctChange >= 0,
    },
  };
}

interface StoryTrendVisualizationProps {
  story: StoryCluster;
  compact?: boolean;
  defaultMode?: 'sentiment' | 'price';
  className?: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload as StoryTrendPoint;
    const isPositive = dataPoint.sentiment >= 0;
    return (
      <div className="rounded-[8px] bg-surface-container-high border border-outline-variant/60 p-2.5 shadow-md m3-body-small text-on-surface">
        <div className="font-bold text-on-surface mb-1 flex items-center justify-between gap-3">
          <span>{label}</span>
          <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
            isPositive ? 'bg-secondary-container text-on-secondary-container' : 'bg-error-container text-on-error-container'
          }`}>
            {isPositive ? `+${dataPoint.sentiment}% Sentiment` : `${dataPoint.sentiment}% Sentiment`}
          </span>
        </div>
        <div className="text-on-surface-variant flex items-center justify-between gap-4">
          <span>Price / Market Index:</span>
          <span className="font-bold text-on-surface font-mono">{dataPoint.priceIndex}</span>
        </div>
      </div>
    );
  }
  return null;
};

/**
 * Recharts visualization displaying historical price and sentiment trends for individual news items.
 */
export const StoryTrendVisualization: React.FC<StoryTrendVisualizationProps> = ({
  story,
  compact = false,
  defaultMode = 'sentiment',
  className = '',
}) => {
  const [mode, setMode] = useState<'sentiment' | 'price'>(defaultMode);

  const { data, metrics } = useMemo(() => generateStoryTrendData(story), [story]);

  // Color tokens mapped to M3 semantic roles
  const strokeColor = mode === 'sentiment'
    ? metrics.currentSentiment >= 0 ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-error)'
    : metrics.isUp ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-error)';

  const fillColor = mode === 'sentiment'
    ? metrics.currentSentiment >= 0 ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-error)'
    : metrics.isUp ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-error)';

  return (
    <div
      className={`rounded-[12px] bg-surface-container-low border border-outline-variant/40 p-3 sm:p-4 space-y-2.5 ${className}`}
      data-testid="story-trend-chart-container"
    >
      {/* Chart Header: Controls & Key Stat Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Icon name="insights" size={16} className="text-primary flex-shrink-0" />
          <span className="m3-label-medium font-bold text-on-surface uppercase tracking-wider">
            {mode === 'sentiment' ? 'Historical Sentiment Trajectory' : 'Price / Valuation Trend'}
          </span>
        </div>

        {/* View Toggle (M3 Segmented Pill) */}
        <div className="inline-flex rounded-full bg-surface-container-high p-0.5 border border-outline-variant/40 text-[11px] font-medium" role="group" aria-label="Trend Mode">
          <button
            type="button"
            onClick={() => setMode('sentiment')}
            className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary ${
              mode === 'sentiment'
                ? 'bg-secondary-container text-on-secondary-container font-semibold shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            data-testid="chart-tab-sentiment"
          >
            Sentiment
          </button>
          <button
            type="button"
            onClick={() => setMode('price')}
            className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary ${
              mode === 'price'
                ? 'bg-secondary-container text-on-secondary-container font-semibold shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            data-testid="chart-tab-price"
          >
            Price / Index
          </button>
        </div>
      </div>

      {/* Metrics Snapshot Bar */}
      <div className="grid grid-cols-3 gap-2 py-1.5 px-2.5 rounded-[8px] bg-surface-container/60 border border-outline-variant/30 text-center m3-label-small">
        <div>
          <span className="text-on-surface-variant/75 block text-[10px] uppercase tracking-wider">7D Shift</span>
          <span className={`font-bold font-mono ${metrics.isUp ? 'text-primary' : 'text-error'}`}>
            {metrics.pctChange > 0 ? `+${metrics.pctChange}%` : `${metrics.pctChange}%`}
          </span>
        </div>
        <div>
          <span className="text-on-surface-variant/75 block text-[10px] uppercase tracking-wider">Sentiment Score</span>
          <span className={`font-bold font-mono ${metrics.currentSentiment >= 0 ? 'text-primary' : 'text-error'}`}>
            {metrics.currentSentiment > 0 ? `+${metrics.currentSentiment}` : metrics.currentSentiment}
          </span>
        </div>
        <div>
          <span className="text-on-surface-variant/75 block text-[10px] uppercase tracking-wider">Volatility</span>
          <span className="font-semibold text-on-surface">
            {metrics.volatility}
          </span>
        </div>
      </div>

      {/* Recharts Area / Line Chart Container */}
      <div className="w-full pt-1" style={{ height: compact ? 130 : 160 }}>
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'sentiment' ? (
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id={`grad-sent-${story.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={fillColor} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={fillColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                stroke="currentColor"
                className="text-on-surface-variant/60 text-[10px]"
                tickLine={false}
                axisLine={{ stroke: 'rgba(150, 150, 150, 0.2)' }}
              />
              <YAxis
                domain={[-100, 100]}
                stroke="currentColor"
                className="text-on-surface-variant/60 text-[10px]"
                tickLine={false}
                axisLine={false}
                ticks={[-80, 0, 80]}
              />
              <ReferenceLine y={0} stroke="rgba(150, 150, 150, 0.35)" strokeDasharray="3 3" />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="sentiment"
                stroke={strokeColor}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#grad-sent-${story.id})`}
                activeDot={{ r: 4, stroke: strokeColor, strokeWidth: 1.5, fill: 'var(--md-sys-color-surface-container-lowest)' }}
              />
            </AreaChart>
          ) : (
            <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="date"
                stroke="currentColor"
                className="text-on-surface-variant/60 text-[10px]"
                tickLine={false}
                axisLine={{ stroke: 'rgba(150, 150, 150, 0.2)' }}
              />
              <YAxis
                domain={['auto', 'auto']}
                stroke="currentColor"
                className="text-on-surface-variant/60 text-[10px]"
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="priceIndex"
                stroke={strokeColor}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: strokeColor, strokeWidth: 1.5, fill: 'var(--md-sys-color-surface-container-lowest)' }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
