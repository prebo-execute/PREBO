import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Icon } from '../components/ui/Icon';
import { Chip } from '../components/ui/Chip';
import { OpportunityBadge } from '../components/ui/Badge';
import { LinearProgress } from '../components/ui/LinearProgress';

interface OpportunitiesProps {
  onOpenStory: (id: string) => void;
}

export const Opportunities: React.FC<OpportunitiesProps> = ({ onOpenStory }) => {
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getOpportunities()
      .then(res => setOpportunities(res.opportunities))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const types = ['all', 'funding', 'launch', 'market_gap', 'regulation_shift', 'acquisition'];

  const filtered = selectedType === 'all'
    ? opportunities
    : opportunities.filter(o => o.opportunity_type === selectedType);

  return (
    <div className="min-h-screen bg-surface text-on-surface py-8 px-4 sm:px-6 lg:px-8" data-testid="opportunities-page">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Page Header */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center space-x-2 m3-label-medium font-bold uppercase tracking-widest text-tertiary">
            <Icon name="lightbulb" size={18} className="text-tertiary" filled />
            <span>AI Opportunity Radar</span>
          </div>
          <h1 className="m3-headline-medium sm:m3-headline-large text-on-surface font-semibold">
            Startup &amp; Market Opportunities
          </h1>
          <p className="m3-body-medium text-on-surface-variant max-w-2xl leading-relaxed">
            Synthesized market gaps, sudden regulatory shifts, venture funding signals, and ecosystem openings extracted directly from ingested global intelligence feeds.
          </p>

          {/* Type Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-outline-variant/60">
            <span className="m3-label-medium text-on-surface-variant font-medium mr-2 flex items-center space-x-1.5">
              <Icon name="filter_list" size={16} />
              <span>Signal Type:</span>
            </span>
            {types.map(t => {
              const isSelected = selectedType === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedType(t)}
                  className={`h-8 px-3.5 rounded-lg m3-label-medium capitalize transition-all state-layer flex items-center space-x-1.5 ${
                    isSelected
                      ? 'bg-secondary-container text-on-secondary-container font-semibold shadow-xs'
                      : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface'
                  }`}
                  data-testid={`opportunity-filter-${t}`}
                >
                  {isSelected && <Icon name="check" size={16} className="text-on-secondary-container" />}
                  <span>{t.replace('_', ' ')}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Opportunities Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="p-6 bg-surface-container-low border border-outline-variant/60 rounded-xl animate-pulse space-y-4">
                <div className="h-5 w-28 bg-surface-container-highest rounded"></div>
                <div className="h-6 w-full bg-surface-container-highest rounded"></div>
                <div className="h-10 bg-surface-container-highest rounded"></div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-center m3-body-medium text-on-surface-variant">
            No opportunities found for the selected filter type.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map(opp => (
              <article
                key={opp.id}
                className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-5 sm:p-6 flex flex-col justify-between hover:border-outline hover:shadow-sm transition-all"
                data-testid="opportunity-card"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-outline-variant/50">
                    <OpportunityBadge label={opp.opportunity_type.replace('_', ' ')} />
                    <span className="m3-label-medium text-on-surface-variant">
                      Story Score: <strong className="text-on-surface font-semibold">{opp.importance}/10</strong>
                    </span>
                  </div>

                  <p className="m3-title-medium text-on-surface font-medium leading-snug">
                    {opp.idea}
                  </p>

                  {/* Confidence Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between m3-label-small text-on-surface-variant">
                      <span>Model Confidence</span>
                      <span className="font-semibold text-on-surface">{Math.round(opp.confidence * 100)}%</span>
                    </div>
                    <LinearProgress value={Math.round(opp.confidence * 100)} />
                  </div>
                </div>

                {/* Source Story Link */}
                <div className="pt-4 mt-4 border-t border-outline-variant/50 flex items-center justify-between">
                  <span className="m3-body-small text-on-surface-variant line-clamp-1 max-w-[220px]">
                    From: {opp.story_title}
                  </span>
                  <button
                    onClick={() => onOpenStory(opp.story_id)}
                    className="inline-flex items-center space-x-1.5 m3-label-medium font-semibold text-primary hover:text-primary/80 state-layer px-2.5 py-1 rounded-full transition-colors"
                    data-testid="btn-opportunity-story-link"
                  >
                    <span>Inspect Story</span>
                    <Icon name="open_in_new" size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};
