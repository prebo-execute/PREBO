import React, { useState, useEffect, useRef } from 'react';
import { StoryCluster } from '../types';
import { api } from '../api';
import { StoryCard } from '../components/StoryCard';
import { MarketTrendIndicator } from '../components/MarketTrendIndicator';
import { StoryTrendVisualization } from '../components/StoryTrendVisualization';
import { ExecutiveBriefing } from '../components/ExecutiveBriefing';
import { Icon, Button, Chip, ImportanceBadge, OpportunityBadge, Card } from '../components/ui';

interface DashboardProps {
  onOpenStory: (id: string) => void;
  onNavigateTab: (tab: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All Feeds', icon: 'explore' as const, image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80' },
  { id: 'world', label: 'World', icon: 'public' as const, image: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1200&q=80' },
  { id: 'markets', label: 'Markets', icon: 'insights' as const, image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80' },
  { id: 'business', label: 'Business', icon: 'person' as const, image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80' },
  { id: 'ai', label: 'AI & Tech', icon: 'bolt' as const, image: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&w=1200&q=80' },
  { id: 'startups', label: 'Startups', icon: 'trending_up' as const, image: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1200&q=80' },
];

export const Dashboard: React.FC<DashboardProps> = ({
  onOpenStory,
  onNavigateTab,
  searchQuery: externalSearchQuery,
  onSearchChange: externalOnSearchChange,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [minImportance, setMinImportance] = useState<number>(1);
  const [internalSearchQuery, setInternalSearchQuery] = useState<string>('');

  const activeSearchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const handleSearchChange = (val: string) => {
    if (externalOnSearchChange) {
      externalOnSearchChange(val);
    }
    setInternalSearchQuery(val);
  };

  const [stories, setStories] = useState<StoryCluster[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // SSE real-time state
  const [newStoriesCount, setNewStoriesCount] = useState<number>(0);
  const pendingNewStories = useRef<StoryCluster[]>([]);

  // Right rail data
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [topAlerts, setTopAlerts] = useState<StoryCluster[]>([]);

  // Fetch feed items
  const loadFeed = async (showLoading = true, queryOverride?: string) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const qVal = queryOverride !== undefined ? queryOverride : activeSearchQuery;
      const res = await api.getFeed({
        category: selectedCategory,
        min_importance: minImportance,
        q: qVal.trim() || undefined,
        limit: 30,
      });
      setStories(res.stories);
      setNewStoriesCount(0);
      pendingNewStories.current = [];
    } catch (err: any) {
      setError(err.message || 'Failed to load intelligence feed');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed(true);
  }, [selectedCategory, minImportance]);

  // Debounced search query reload to fetch matching stories from server
  useEffect(() => {
    const handler = setTimeout(() => {
      loadFeed(false);
    }, 250);
    return () => clearTimeout(handler);
  }, [activeSearchQuery]);

  useEffect(() => {
    api.getOpportunities().then((res) => setOpportunities(res.opportunities.slice(0, 4))).catch(() => {});
    api.getMarketPulse().then((res) => setTrends(res.trends.slice(0, 6))).catch(() => {});
  }, []);

  useEffect(() => {
    const highAlerts = stories.filter((s) => s.importance >= 8).slice(0, 3);
    setTopAlerts(highAlerts);
  }, [stories]);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let fallbackPollInterval: NodeJS.Timeout | null = null;

    try {
      eventSource = new EventSource('/api/stream');
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'story' && payload.story) {
            const incoming: StoryCluster = payload.story;
            if (!stories.some((s) => s.id === incoming.id) && !pendingNewStories.current.some((s) => s.id === incoming.id)) {
              pendingNewStories.current.unshift(incoming);
              setNewStoriesCount(pendingNewStories.current.length);
            }
          }
        } catch {
          // ignore
        }
      };

      eventSource.onerror = () => {
        if (!fallbackPollInterval) {
          fallbackPollInterval = setInterval(() => {
            loadFeed(false);
          }, 30000);
        }
      };
    } catch {
      fallbackPollInterval = setInterval(() => {
        loadFeed(false);
      }, 30000);
    }

    return () => {
      if (eventSource) eventSource.close();
      if (fallbackPollInterval) clearInterval(fallbackPollInterval);
    };
  }, [stories, selectedCategory, minImportance, activeSearchQuery]);

  const handleApplyNewStories = () => {
    setStories((prev) => [...pendingNewStories.current, ...prev]);
    pendingNewStories.current = [];
    setNewStoriesCount(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSave = async (story: StoryCluster) => {
    const nextSaved = !story.is_saved;
    setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, is_saved: nextSaved } : s)));
    try {
      await api.toggleSaveStory(story.id, nextSaved);
    } catch {
      setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, is_saved: !nextSaved } : s)));
    }
  };

  const currentCategoryObj = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];

  // Filter existing stories by title and content (summary, strategic impact / why_it_matters, tags, and sources)
  const trimmedSearch = activeSearchQuery.trim().toLowerCase();
  const visibleStories = stories.filter((story) => {
    if (!trimmedSearch) return true;
    const titleMatch = story.title?.toLowerCase().includes(trimmedSearch);
    const summaryMatch = story.summary?.toLowerCase().includes(trimmedSearch);
    const impactMatch = story.why_it_matters?.toLowerCase().includes(trimmedSearch);
    const tagMatch = story.tags?.some((t) => t.toLowerCase().includes(trimmedSearch));
    const sourceMatch = story.sources?.some((s) => s.name?.toLowerCase().includes(trimmedSearch));
    return titleMatch || summaryMatch || impactMatch || tagMatch || sourceMatch;
  });

  const heroStory = visibleStories.length > 0 ? visibleStories[0] : null;
  const feedStories = visibleStories.length > 0 ? visibleStories.slice(1) : [];

  return (
    <div className="min-h-screen bg-surface text-on-surface" data-testid="dashboard-page">
      {/* Search & Filter App Bar Container */}
      <div className="bg-surface-container-low border-b border-outline-variant/40 py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* M3 Search Bar Container (48dp height, 28dp radius) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadFeed(true);
            }}
            className="relative flex-1 max-w-lg"
          >
            <div className="relative flex items-center h-12 rounded-[28px] bg-surface-container-high border border-outline-variant/40 px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
              <Icon name="search" size={20} className="text-on-surface-variant mr-3 flex-shrink-0" />
              <input
                type="text"
                value={activeSearchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search companies, topics, or keywords..."
                className="w-full bg-transparent m3-body-medium text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
                data-testid="feed-search-input"
              />
              {activeSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    handleSearchChange('');
                    loadFeed(true, '');
                  }}
                  className="text-on-surface-variant hover:text-on-surface p-1 rounded-full transition-colors"
                  aria-label="Clear search"
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>
          </form>

          {/* Controls: Importance threshold & Refresh */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[8px] bg-surface-container border border-outline-variant/40">
              <span className="m3-label-medium text-on-surface-variant font-medium">Min Importance:</span>
              <select
                value={minImportance}
                onChange={(e) => setMinImportance(Number(e.target.value))}
                className="bg-transparent m3-label-large font-bold text-on-surface focus:outline-none cursor-pointer"
                data-testid="filter-min-importance"
              >
                <option value={1} className="bg-surface-container text-on-surface">All Stories (1+)</option>
                <option value={6} className="bg-surface-container text-on-surface">Notable (6+)</option>
                <option value={8} className="bg-surface-container text-on-surface">High Impact (8+)</option>
                <option value={9} className="bg-surface-container text-on-surface">Critical (9+)</option>
              </select>
            </div>

            <button
              onClick={() => loadFeed(true)}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-surface-container text-on-surface-variant hover:bg-on-surface-variant/[0.08] transition-colors focus-visible:outline-3 focus-visible:outline-primary border border-outline-variant/40"
              title="Refresh feeds"
              data-testid="btn-refresh-feed"
              aria-label="Refresh feed"
            >
              <Icon name="refresh" size={18} />
            </button>
          </div>
        </div>

        {/* Compact Viewport Filter Chips Row (< 600px) */}
        <div className="md:hidden flex items-center gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar" aria-label="Category Filter Chips">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <Chip
                key={cat.id}
                selected={isSelected}
                icon={<Icon name={cat.icon} size={16} filled={isSelected} />}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.label}
              </Chip>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Left Drawer / Rail, Center Feed, Right Supporting Pane */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_320px] gap-6 items-start">

          {/* ================= LEFT RAIL: M3 NAVIGATION DRAWER ================= */}
          <aside className="hidden md:block sticky top-20 z-10" aria-label="Category Filters">
            <div className="rounded-[16px] bg-surface-container-low border border-outline-variant/30 p-2.5 flex flex-col gap-1">
              <div className="px-3 py-2 m3-label-small uppercase tracking-wider text-on-surface-variant/80 font-bold border-b border-outline-variant/30">
                Categories
              </div>
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-full m3-label-large transition-colors flex items-center justify-between state-layer ${
                      isSelected
                        ? 'bg-secondary-container text-on-secondary-container font-semibold'
                        : 'text-on-surface-variant hover:bg-on-surface-variant/[0.08]'
                    }`}
                    data-testid={`feed-category-tab-${cat.id}`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon name={cat.icon} size={18} filled={isSelected} />
                      <span className="truncate">{cat.label}</span>
                    </div>
                  </button>
                );
              })}

              <div className="pt-2 mt-2 border-t border-outline-variant/30">
                <button
                  onClick={() => onNavigateTab('opportunities')}
                  className="w-full text-left px-3.5 py-2 rounded-full m3-label-medium text-tertiary font-bold hover:bg-tertiary-container/30 transition-colors flex items-center gap-2"
                  data-testid="left-rail-opportunity-link"
                >
                  <Icon name="bolt" size={16} />
                  <span>Opportunity Radar</span>
                </button>
              </div>
            </div>
          </aside>

          {/* ================= CENTER FEED ================= */}
          <main className="space-y-6 min-w-0" aria-label="News Briefing Feed">

            {/* M3 Extended-Label Tonal Button for "N new stories" */}
            {newStoriesCount > 0 && (
              <div className="flex justify-center sticky top-20 z-20">
                <Button
                  variant="tonal"
                  onClick={handleApplyNewStories}
                  icon={<Icon name="refresh" size={18} />}
                  className="shadow-md"
                  data-testid="sse-new-stories-pill"
                >
                  {newStoriesCount} new story updates &bull; Click to load
                </Button>
              </div>
            )}

            {/* Category Banner Container */}
            <div
              className="relative rounded-[12px] bg-surface-container-low border border-outline-variant/40 overflow-hidden"
              data-testid="category-header-banner"
            >
              <div className="h-28 sm:h-32 w-full relative">
                <img
                  src={currentCategoryObj.image}
                  alt={currentCategoryObj.label}
                  loading="lazy"
                  className="w-full h-full object-cover filter grayscale opacity-20"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-surface-container-low/70 to-transparent p-5 sm:p-6 flex flex-col justify-end">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="m3-label-small uppercase tracking-widest text-primary font-bold">
                      PREBO Intelligence Stream
                    </span>
                    {trimmedSearch && (
                      <span className="m3-label-small px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-semibold">
                        Filtering by: &ldquo;{activeSearchQuery}&rdquo; ({visibleStories.length} {visibleStories.length === 1 ? 'story' : 'stories'})
                      </span>
                    )}
                  </div>
                  <h1 className="m3-headline-medium text-on-surface font-semibold truncate">
                    {trimmedSearch ? `Search Results: “${activeSearchQuery}”` : `${currentCategoryObj.label} Briefing`}
                  </h1>
                </div>
              </div>
            </div>

            {/* Loading Skeleton */}
            {loading ? (
              <div className="space-y-4" data-testid="feed-loading-skeleton">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-5 rounded-[12px] bg-surface-container-low border border-outline-variant/30 animate-pulse space-y-3">
                    <div className="h-4 w-28 rounded bg-surface-container-highest" />
                    <div className="h-6 w-3/4 rounded bg-surface-container-highest" />
                    <div className="h-12 w-full rounded bg-surface-container-highest" />
                  </div>
                ))}
              </div>
            ) : error ? (
              /* Error State with Retry */
              <div
                className="p-8 rounded-[12px] bg-surface-container-low border border-outline-variant/40 text-center space-y-3"
                data-testid="feed-error-state"
              >
                <Icon name="error" size={32} filled className="text-error mx-auto" />
                <h3 className="m3-title-large text-on-surface font-semibold">Unable to Load Briefing</h3>
                <p className="m3-body-medium text-on-surface-variant">{error}</p>
                <Button
                  variant="filled"
                  onClick={() => loadFeed(true)}
                  className="mt-2"
                  data-testid="feed-retry-button"
                >
                  Retry Feed
                </Button>
              </div>
            ) : visibleStories.length === 0 ? (
              /* Empty State / No Results Feedback */
              trimmedSearch ? (
                <div
                  className="p-8 sm:p-12 rounded-[16px] bg-surface-container-low border border-outline-variant/40 text-center space-y-4 max-w-xl mx-auto"
                  data-testid="feed-empty-state"
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center mx-auto">
                    <Icon name="search_off" size={36} />
                  </div>
                  <div className="space-y-1.5">
                    <span className="m3-label-small uppercase tracking-widest text-primary font-bold">
                      No Search Matches
                    </span>
                    <h3 className="m3-headline-small text-on-surface font-semibold">
                      No stories found for &ldquo;{activeSearchQuery}&rdquo;
                    </h3>
                    <p className="m3-body-medium text-on-surface-variant max-w-md mx-auto leading-relaxed">
                      We searched story headlines, summaries, strategic impact analyses, and topic tags across intelligence feeds, but found no matching records.
                    </p>
                  </div>

                  {/* Helpful suggestions */}
                  <div className="p-4 rounded-[12px] bg-surface-container/70 border border-outline-variant/30 text-left text-on-surface-variant m3-body-small space-y-1.5 max-w-md mx-auto">
                    <div className="font-semibold text-on-surface flex items-center gap-1.5">
                      <Icon name="lightbulb" size={16} className="text-tertiary" />
                      <span>Search Suggestions</span>
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 pl-1 text-on-surface-variant/90">
                      <li>Check for spelling errors or try broader keywords</li>
                      <li>Try searching for key entities (e.g. OpenAI, Nvidia, Apple, TSMC)</li>
                      {minImportance > 1 && (
                        <li>Lower the minimum importance threshold (currently {minImportance}+)</li>
                      )}
                      {selectedCategory !== 'all' && (
                        <li>Switch category filter from &ldquo;{currentCategoryObj.label}&rdquo; to &ldquo;All Feeds&rdquo;</li>
                      )}
                    </ul>
                  </div>

                  {/* Quick Topic Chips */}
                  <div className="pt-1">
                    <span className="m3-label-small text-on-surface-variant block mb-2 font-medium">
                      Try one of these active topics:
                    </span>
                    <div className="flex flex-wrap justify-center gap-2">
                      {['AI', 'NVIDIA', 'Markets', 'Semiconductors', 'Startups', 'Energy'].map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => handleSearchChange(topic)}
                          className="px-3 py-1 rounded-full bg-surface-container-high hover:bg-secondary-container hover:text-on-secondary-container border border-outline-variant/40 m3-label-small text-on-surface transition-colors cursor-pointer"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <Button
                      variant="filled"
                      onClick={() => handleSearchChange('')}
                      icon={<Icon name="close" size={16} />}
                      data-testid="btn-clear-search"
                    >
                      Clear Search
                    </Button>
                    {(selectedCategory !== 'all' || minImportance > 1) && (
                      <Button
                        variant="outlined"
                        onClick={() => {
                          handleSearchChange('');
                          setMinImportance(1);
                          setSelectedCategory('all');
                        }}
                        icon={<Icon name="refresh" size={16} />}
                      >
                        Reset All Filters
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  className="p-12 rounded-[12px] bg-surface-container-low border border-outline-variant/40 text-center space-y-3"
                  data-testid="feed-empty-state"
                >
                  <h3 className="m3-title-large text-on-surface font-semibold">No Stories Found</h3>
                  <p className="m3-body-medium text-on-surface-variant max-w-sm mx-auto">
                    No articles currently match your filter criteria or importance score threshold. Try lowering the threshold or clearing your search.
                  </p>
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setMinImportance(1);
                      handleSearchChange('');
                      setSelectedCategory('all');
                    }}
                    className="mt-2"
                  >
                    Reset Filters
                  </Button>
                </div>
              )
            ) : (
              <>
                {/* AI-Powered Executive Daily Briefing */}
                <ExecutiveBriefing onOpenStoryCategory={(cat) => setSelectedCategory(cat)} />

                {/* Hero "Top Story" Large Filled Card (Headline Medium) */}
                {heroStory && (
                  <div
                    className="rounded-[16px] bg-surface-container border border-outline-variant/60 p-5 sm:p-6 relative space-y-3"
                    data-testid="hero-top-story"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/40">
                      <div className="flex items-center gap-2">
                        <ImportanceBadge score={heroStory.importance} />
                        <span className="m3-label-small uppercase tracking-wider text-primary font-bold">
                          {heroStory.category}
                        </span>
                        {heroStory.category === 'markets' && (
                          <MarketTrendIndicator story={heroStory} />
                        )}
                      </div>
                      <span className="m3-label-small text-on-surface-variant">
                        Reported across {heroStory.sources.length} outlets
                      </span>
                    </div>

                    <h2
                      onClick={() => onOpenStory(heroStory.id)}
                      className="m3-headline-medium font-semibold text-on-surface leading-tight cursor-pointer hover:text-primary transition-colors"
                      data-testid="hero-story-title"
                    >
                      {heroStory.title}
                    </h2>

                    <p className="m3-body-large text-on-surface-variant leading-relaxed">
                      {heroStory.summary}
                    </p>

                    <div className="rounded-[12px] p-3.5 bg-secondary-container/60 border border-outline-variant/30 m3-body-small text-on-secondary-container">
                      <strong className="text-on-surface font-semibold">Strategic Impact: </strong>
                      <span>{heroStory.why_it_matters}</span>
                    </div>

                    {/* Historical Price & Sentiment Trend Trajectory (Recharts) */}
                    <div className="pt-1">
                      <StoryTrendVisualization story={heroStory} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant/40">
                      <div className="m3-label-small text-on-surface-variant">
                        <span>Sources: {heroStory.sources.map((s) => s.name).slice(0, 3).join(', ')}</span>
                      </div>
                      <Button
                        variant="filled"
                        onClick={() => onOpenStory(heroStory.id)}
                        iconTrailing={<Icon name="open_in_new" size={16} />}
                        data-testid="btn-open-hero-story"
                      >
                        Full Briefing
                      </Button>
                    </div>
                  </div>
                )}

                {/* Main Story Cards Feed */}
                <div className="space-y-4">
                  {feedStories.map((story) => (
                    <StoryCard
                      key={story.id}
                      story={story}
                      onOpenStory={onOpenStory}
                      onToggleSave={handleToggleSave}
                    />
                  ))}
                </div>
              </>
            )}
          </main>

          {/* ================= RIGHT RAIL: M3 SUPPORTING PANE ================= */}
          <aside className="space-y-6" aria-label="Intelligence Radar">

            {/* Top Alerts Today */}
            <div
              className="rounded-[12px] bg-surface-container-low border border-outline-variant/40 p-4"
              data-testid="right-rail-top-alerts"
            >
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-outline-variant/40">
                <div className="flex items-center gap-1.5 m3-title-small font-bold text-on-surface">
                  <Icon name="bolt" size={18} className="text-primary" />
                  <span>Top Alerts Today</span>
                </div>
                <button
                  onClick={() => onNavigateTab('alerts')}
                  className="m3-label-small text-primary font-bold uppercase hover:underline"
                >
                  Configure
                </button>
              </div>

              {topAlerts.length > 0 ? (
                <div className="divide-y divide-outline-variant/30">
                  {topAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => onOpenStory(alert.id)}
                      className="cursor-pointer group py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between m3-label-small text-on-surface-variant mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="uppercase font-bold text-primary">{alert.category}</span>
                          {alert.category === 'markets' && (
                            <MarketTrendIndicator story={alert} compact />
                          )}
                        </div>
                        <ImportanceBadge score={alert.importance} />
                      </div>
                      <h4 className="m3-body-medium font-medium text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                        {alert.title}
                      </h4>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="m3-body-small text-on-surface-variant py-2">
                  No high-priority alerts pushed today.
                </div>
              )}
            </div>

            {/* Opportunity Radar */}
            <div
              className="rounded-[12px] bg-surface-container-low border border-outline-variant/40 p-4"
              data-testid="right-rail-opportunities"
            >
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-outline-variant/40">
                <div className="flex items-center gap-1.5 m3-title-small font-bold text-on-surface">
                  <Icon name="bolt" size={18} className="text-tertiary" />
                  <span>Opportunity Radar</span>
                </div>
                <button
                  onClick={() => onNavigateTab('opportunities')}
                  className="m3-label-small text-tertiary font-bold uppercase hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="space-y-2.5">
                {opportunities.map((opp) => (
                  <div
                    key={opp.id}
                    onClick={() => onOpenStory(opp.story_id)}
                    className="p-3 rounded-[8px] bg-tertiary-container/30 border border-outline-variant/30 hover:border-tertiary transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between m3-label-small uppercase font-bold text-on-tertiary-container mb-1">
                      <span>{opp.opportunity_type}</span>
                      <span className="text-on-surface-variant font-medium">{Math.round(opp.confidence * 100)}% Conf.</span>
                    </div>
                    <p className="m3-body-small text-on-surface line-clamp-2 font-normal">
                      {opp.idea}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Trending Topics */}
            <div
              className="rounded-[12px] bg-surface-container-low border border-outline-variant/40 p-4"
              data-testid="right-rail-trending-topics"
            >
              <div className="flex items-center gap-1.5 m3-title-small font-bold text-on-surface pb-2 mb-3 border-b border-outline-variant/40">
                <Icon name="trending_up" size={18} className="text-primary" />
                <span>Trending Topics</span>
              </div>
              <div className="divide-y divide-outline-variant/30">
                {trends.map((t, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 m3-body-small first:pt-0 last:pb-0">
                    <span className="font-medium text-on-surface">{t.topic}</span>
                    <span className="m3-label-small text-on-surface-variant">
                      {t.mention_count} reports &bull; <strong className="capitalize">{t.prevailing_sentiment}</strong>
                    </span>
                  </div>
                ))}
              </div>
              <p className="m3-label-small text-on-surface-variant/70 mt-3 italic">
                * News-derived frequency &amp; sentiment metrics.
              </p>
            </div>

          </aside>

        </div>
      </div>
    </div>
  );
};
