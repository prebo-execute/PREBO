import React, { useState } from 'react';
import { StoryCluster } from '../types';
import { api } from '../api';
import { Icon, ImportanceBadge } from './ui';
import { MarketTrendIndicator } from './MarketTrendIndicator';
import { StoryTrendVisualization } from './StoryTrendVisualization';

interface StoryCardProps {
  story: StoryCluster;
  onOpenStory: (id: string) => void;
  onToggleSave?: (story: StoryCluster) => void;
  isHero?: boolean;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  story,
  onOpenStory,
  onToggleSave,
  isHero = false,
}) => {
  const [showTrend, setShowTrend] = useState<boolean>(false);
  const [flaggedNotImportant, setFlaggedNotImportant] = useState<boolean>(false);
  const [flagging, setFlagging] = useState<boolean>(false);

  const handleFlagNotImportant = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (flagging) return;
    setFlagging(true);
    try {
      const nextSignal = flaggedNotImportant ? 'helpful' : 'not_important';
      await api.submitStoryFeedback(story.id, nextSignal);
      setFlaggedNotImportant(!flaggedNotImportant);
    } catch {
      // ignore transient network errors
    } finally {
      setFlagging(false);
    }
  };

  const timeAgo = (isoDate: string) => {
    try {
      const diffMs = Date.now() - new Date(isoDate).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 60) return `${Math.max(1, diffMins)}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${Math.floor(diffHours / 24)}d ago`;
    } catch {
      return 'recent';
    }
  };

  return (
    <article
      className={`rounded-[12px] p-4 sm:p-5 transition-all duration-200 state-layer ${
        isHero
          ? 'bg-surface-container-low border border-outline-variant/60 hover:bg-surface-container'
          : 'bg-surface border border-outline-variant/50 hover:bg-surface-container-low hover:border-outline'
      }`}
      data-testid="story-card"
    >
      {/* Top Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-outline-variant/40">
        <div className="flex flex-wrap items-center gap-2">
          <ImportanceBadge score={story.importance} />
          <span className="m3-label-small uppercase tracking-wider text-primary font-bold">
            {story.category}
          </span>
          {story.category === 'markets' && (
            <MarketTrendIndicator story={story} />
          )}
          <span className="text-outline">&bull;</span>
          <span className="text-on-surface-variant m3-label-small">
            {timeAgo(story.published_at)}
          </span>
        </div>

        {/* M3 Save Bookmark Toggle Button */}
        {onToggleSave && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(story);
            }}
            className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors focus-visible:outline-3 focus-visible:outline-primary ${
              story.is_saved
                ? 'bg-secondary-container text-on-secondary-container'
                : 'text-on-surface-variant hover:bg-on-surface-variant/[0.08]'
            }`}
            title={story.is_saved ? 'Remove from saved' : 'Save for later'}
            data-testid="story-save-button"
            aria-label="Save story"
          >
            <Icon name="bookmark" size={18} filled={story.is_saved} />
          </button>
        )}
      </div>

      {/* Headline */}
      <h3
        onClick={() => onOpenStory(story.id)}
        className={`${
          isHero ? 'm3-headline-medium' : 'm3-title-large'
        } font-semibold text-on-surface leading-snug cursor-pointer hover:text-primary transition-colors mb-2`}
        data-testid="story-card-title"
      >
        {story.title}
      </h3>

      {/* Summary */}
      <p className="m3-body-medium text-on-surface-variant line-clamp-2 mb-3">
        {story.summary}
      </p>

      {/* Why it Matters Tonal Container (secondary-container, 12dp) */}
      <div className="rounded-[12px] p-3 bg-secondary-container/50 border border-outline-variant/30 m3-body-small text-on-secondary-container mb-3">
        <strong className="font-semibold text-on-surface">Why it matters: </strong>
        <span>{story.why_it_matters}</span>
      </div>

      {/* Historical Price/Sentiment Trend Visualization (Recharts) */}
      {showTrend && (
        <div className="mb-3">
          <StoryTrendVisualization story={story} compact />
        </div>
      )}

      {/* Bottom Footer: Sources, Opportunities, Engagement */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-outline-variant/40 m3-label-small text-on-surface-variant">
        {/* Source Assist Chips (8dp radius) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-on-surface-variant/70">Sources:</span>
          {story.sources.slice(0, 3).map((src, i) => (
            <span
              key={i}
              className="inline-flex items-center px-2 py-0.5 rounded-[8px] bg-surface-container-high border border-outline-variant/40 text-on-surface font-medium"
            >
              {src.name}
            </span>
          ))}
          {story.sources.length > 3 && (
            <span className="text-on-surface-variant font-medium">
              +{story.sources.length - 3} more
            </span>
          )}
        </div>

        {/* Action Link, Trend Toggle & Engagement Counts */}
        <div className="flex items-center gap-3">
          {/* Trend Analysis Toggle Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowTrend(!showTrend);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full m3-label-small font-semibold transition-all border cursor-pointer ${
              showTrend
                ? 'bg-secondary-container text-on-secondary-container border-secondary/40 shadow-xs'
                : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant border-outline-variant/40'
            }`}
            data-testid="story-trend-toggle-btn"
            aria-expanded={showTrend}
            aria-label={showTrend ? 'Hide trend analysis' : 'Show historical price and sentiment trends'}
          >
            <Icon name="insights" size={14} className={showTrend ? 'text-secondary' : 'text-primary'} />
            <span>{showTrend ? 'Hide Trends' : 'Price / Sentiment Trend'}</span>
          </button>

          {story.engagement && (
            <div className="hidden sm:flex items-center gap-2.5 text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <Icon name="thumb_up" size={14} />
                <span>{story.engagement.likesCount}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Icon name="chat" size={14} />
                <span>{story.engagement.commentsCount}</span>
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleFlagNotImportant}
            disabled={flagging}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md m3-label-small transition-colors cursor-pointer ${
              flaggedNotImportant
                ? 'bg-error-container text-on-error-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
            title="Flag this story as not important to improve future alert precision"
            data-testid="story-not-important-btn"
          >
            <Icon name="cancel" size={14} />
            <span>{flaggedNotImportant ? 'Flagged' : 'Not important'}</span>
          </button>

          <button
            onClick={() => onOpenStory(story.id)}
            className="inline-flex items-center gap-1 text-primary m3-label-large font-bold hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded px-1"
            data-testid="story-read-briefing-btn"
          >
            <span>Briefing</span>
            <Icon name="open_in_new" size={16} />
          </button>
        </div>
      </div>
    </article>
  );
};
