import React, { useState, useEffect } from 'react';
import { ExecutiveBriefing as ExecutiveBriefingType } from '../types';
import { api } from '../api';
import { Icon } from './ui/Icon';

interface ExecutiveBriefingProps {
  onOpenStoryCategory?: (category: string) => void;
  className?: string;
}

export const ExecutiveBriefing: React.FC<ExecutiveBriefingProps> = ({
  onOpenStoryCategory,
  className = '',
}) => {
  const [briefing, setBriefing] = useState<ExecutiveBriefingType | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBriefing(false);
  }, []);

  const loadBriefing = async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await api.getExecutiveBriefing(forceRefresh);
      if (res && res.briefing) {
        setBriefing(res.briefing);
      }
    } catch (err: any) {
      console.error('Failed to load executive briefing:', err);
      setError(err.message || 'Unable to load executive briefing');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCopy = () => {
    if (!briefing) return;
    const text = `PREBO Executive Daily Briefing (${briefing.date})
${briefing.headlineSummary}

Synthesis:
${briefing.executiveSummary}

Market Outlook:
${briefing.marketOutlook.summary} (Key Risk: ${briefing.marketOutlook.keyRisk})

Actionable Insights:
${briefing.actionableInsights.map((item, i) => `${i + 1}. ${item}`).join('\n')}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div
        className={`rounded-[16px] bg-surface-container border border-outline-variant/60 p-5 sm:p-6 space-y-4 animate-pulse ${className}`}
        data-testid="executive-briefing-skeleton"
      >
        <div className="flex items-center justify-between">
          <div className="h-5 w-44 rounded bg-surface-container-highest" />
          <div className="h-8 w-24 rounded-full bg-surface-container-highest" />
        </div>
        <div className="h-8 w-3/4 rounded bg-surface-container-highest" />
        <div className="h-16 w-full rounded bg-surface-container-highest" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="h-28 rounded-[12px] bg-surface-container-highest" />
          <div className="h-28 rounded-[12px] bg-surface-container-highest" />
          <div className="h-28 rounded-[12px] bg-surface-container-highest" />
        </div>
      </div>
    );
  }

  if (error && !briefing) {
    return null; // Gracefully degrade if unavailable
  }

  if (!briefing) return null;

  const sentimentColorMap = {
    bullish: 'bg-secondary-container text-on-secondary-container',
    bearish: 'bg-error-container text-on-error-container',
    neutral: 'bg-surface-container-highest text-on-surface-variant',
    divergent: 'bg-tertiary-container text-on-tertiary-container',
  };

  return (
    <section
      className={`rounded-[16px] bg-surface-container border border-outline-variant/60 p-5 sm:p-6 relative space-y-4 shadow-xs ${className}`}
      data-testid="executive-briefing-card"
      aria-label="Executive Intelligence Briefing"
    >
      {/* Top Header & Metadata Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-on-primary m3-label-small font-bold uppercase tracking-wider">
            <Icon name="auto_awesome" size={14} filled />
            <span>Executive Briefing</span>
          </div>

          <span className="m3-label-small px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-medium">
            {briefing.generatedWith === 'heuristic-engine' ? 'Heuristic Intelligence' : 'AI Synthesized Brief'}
          </span>

          <span className="m3-label-small text-on-surface-variant/80 hidden sm:inline">
            &bull; {briefing.totalStoriesAnalyzed} feeds synthesized
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Copy Briefing Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-on-surface m3-label-small font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            title="Copy Executive Summary to clipboard"
            data-testid="executive-briefing-copy-btn"
          >
            <Icon name={copied ? 'check' : 'content_copy'} size={14} className={copied ? 'text-primary' : 'text-on-surface-variant'} />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => loadBriefing(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-on-surface m3-label-small font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            title="Re-synthesize executive briefing"
            data-testid="executive-briefing-refresh-btn"
          >
            <Icon name="refresh" size={14} className={`text-on-surface-variant ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Updating...' : 'Refresh'}</span>
          </button>

          {/* Expand / Collapse Button */}
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-on-surface m3-label-small font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            aria-expanded={expanded}
            data-testid="executive-briefing-toggle-details"
          >
            <Icon name={expanded ? 'expand_less' : 'expand_more'} size={16} className="text-on-surface-variant" />
            <span className="hidden sm:inline">{expanded ? 'Less' : 'Details'}</span>
          </button>
        </div>
      </div>

      {/* Main Headline & Synthesis */}
      <div className="space-y-2">
        <h2
          className="m3-headline-small sm:m3-headline-medium text-on-surface font-semibold tracking-tight leading-snug"
          data-testid="executive-briefing-headline"
        >
          {briefing.headlineSummary}
        </h2>
        <p
          className="m3-body-large text-on-surface-variant leading-relaxed"
          data-testid="executive-briefing-summary"
        >
          {briefing.executiveSummary}
        </p>
      </div>

      {/* Expandable Strategic Pillars & Market Outlook */}
      {expanded && (
        <div className="space-y-4 pt-2 border-t border-outline-variant/30">
          {/* Strategic Thematic Pillars */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="m3-label-medium uppercase tracking-wider text-on-surface-variant font-bold">
                Strategic Intelligence Pillars
              </span>
              <span className="m3-label-small text-on-surface-variant/70">
                Key structural pivots
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {briefing.strategicPillars.map((pillar, idx) => {
                const urgencyStyle =
                  pillar.urgency === 'critical'
                    ? 'bg-error-container text-on-error-container'
                    : pillar.urgency === 'high'
                    ? 'bg-primary-container text-on-primary-container'
                    : 'bg-surface-container-highest text-on-surface-variant';

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-[12px] bg-surface-container-low border border-outline-variant/40 space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${urgencyStyle}`}>
                          {pillar.urgency}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenStoryCategory?.(pillar.category)}
                          className="m3-label-small uppercase tracking-wider font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {pillar.category}
                        </button>
                      </div>
                      <h3 className="m3-title-medium font-bold text-on-surface leading-tight">
                        {pillar.title}
                      </h3>
                      <p className="m3-body-small text-on-surface font-medium line-clamp-2">
                        {pillar.headline}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-outline-variant/30 text-[11px] text-on-surface-variant leading-relaxed">
                      <span className="font-semibold text-on-surface block mb-0.5">Strategic Implication:</span>
                      {pillar.strategicImplication}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Market Outlook & Actionable Insights Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            {/* Market Outlook Card */}
            <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Icon name="trending_up" size={16} className="text-primary" />
                  <span className="m3-label-medium font-bold text-on-surface uppercase tracking-wider">
                    Macro Market Outlook
                  </span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full m3-label-small font-bold uppercase tracking-wider ${sentimentColorMap[briefing.marketOutlook.sentiment] || sentimentColorMap.divergent}`}>
                  {briefing.marketOutlook.sentiment}
                </span>
              </div>
              <p className="m3-body-small text-on-surface-variant leading-relaxed">
                {briefing.marketOutlook.summary}
              </p>
              <div className="pt-2 mt-2 border-t border-outline-variant/30 flex items-start gap-2 text-xs">
                <Icon name="warning" size={16} className="text-tertiary flex-shrink-0 mt-0.5" filled />
                <span className="text-on-surface-variant">
                  <strong className="text-on-surface font-semibold">Primary Risk: </strong>
                  {briefing.marketOutlook.keyRisk}
                </span>
              </div>
            </div>

            {/* Actionable Insights Card */}
            <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/40 space-y-2.5">
              <div className="flex items-center gap-1.5">
                <Icon name="lightbulb" size={16} className="text-tertiary" filled />
                <span className="m3-label-medium font-bold text-on-surface uppercase tracking-wider">
                  Actionable Decision Points
                </span>
              </div>
              <ul className="space-y-2">
                {briefing.actionableInsights.map((insight, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-on-surface leading-relaxed">
                    <span className="flex-shrink-0 w-4 h-4 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold text-[10px] mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
