import React, { useState, useEffect } from 'react';
import { Icon } from '../components/ui/Icon';
import { PreboLogo } from '../components/ui/PreboLogo';
import { ImportanceBadge } from '../components/ui/Badge';

interface PublicPreviewStory {
  id: string;
  title: string;
  category: string;
  importance_score: number;
  published_at: string;
  source_names: string[];
  summary_short: string;
}

interface LandingPageProps {
  onNavigateRegister: () => void;
  onNavigateLogin: () => void;
}

// Scenarios for Opportunity Radar interactive timeline (matching prebo.polsia.io)
const OPPORTUNITY_SCENARIOS = [
  {
    id: 'compliance',
    label: 'Regulation Shift',
    shift: 'A new reporting rule raises the bar for small suppliers.',
    whyItMatters: 'Teams without dedicated compliance staff may need a simpler workflow.',
    opening: 'Could lightweight, audit-ready tooling meet that need?',
  },
  {
    id: 'agent_governance',
    label: 'AI & Autonomous Systems',
    shift: 'More capable AI agents create demand for practical oversight in production.',
    whyItMatters: 'As workflows change, teams need an auditable trail to review automated decisions.',
    opening: 'Can verifiable execution layers protect against unintended automated actions?',
  },
  {
    id: 'inference_infra',
    label: 'Market & Infrastructure',
    shift: 'Advanced semiconductor packaging shortages throttle next-gen GPU deliveries.',
    whyItMatters: 'Enterprise engineering teams face unpredictable tail-latency spikes across clusters.',
    opening: 'Do deterministic kernel-bypass optimizations provide a faster fix than raw hardware scale?',
  },
];

// Interactive steps for "Keep the signal relevant to you"
const PREFERENCES_STEPS = [
  {
    num: '01',
    title: 'Choose your categories',
    desc: 'Focus strictly on World news, Markets, Enterprise shifts, Frontier AI, or Startups.',
  },
  {
    num: '02',
    title: 'Follow a watchlist',
    desc: 'Pin critical tickers, competitor brands, geopolitical entities, or protocols to your radar.',
  },
  {
    num: '03',
    title: 'Set your importance threshold',
    desc: 'Calibrate your minimum score from 1 to 10 so you only get alerted on true market shifters.',
  },
  {
    num: '04',
    title: 'Keep quiet hours',
    desc: 'Mute non-critical dispatch pings outside your trading and operational decision windows.',
  },
  {
    num: '05',
    title: 'Pick instant or digest delivery',
    desc: 'Receive immediate alerts the second stories break, or consolidate into an 8:00 AM executive brief.',
  },
];

// Static fallback stories in case API is unavailable
const STATIC_EXAMPLE_STORIES: PublicPreviewStory[] = [
  {
    id: 'static-1',
    title: 'A reporting shift could leave smaller suppliers without the right tools',
    category: 'regulation',
    importance_score: 8,
    published_at: new Date().toISOString(),
    source_names: ['Federal Register', 'Financial Times'],
    summary_short: 'A new requirement can turn a back-office process into an urgent buying decision for supply-chain vendors.'
  },
  {
    id: 'static-2',
    title: 'More capable AI agents could create demand for practical oversight',
    category: 'ai',
    importance_score: 7,
    published_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    source_names: ['arXiv', 'Hacker News'],
    summary_short: 'As workflows change, teams may need a clearer way to review and authenticate automated model decisions.'
  },
  {
    id: 'static-3',
    title: 'Global Semiconductor Consortium Pledges $45B for Advanced 2nm Packaging',
    category: 'business',
    importance_score: 8,
    published_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    source_names: ['Reuters', 'Bloomberg'],
    summary_short: 'An international joint venture announces three substrate packaging facilities to alleviate back-end throughput constraints.'
  },
  {
    id: 'static-4',
    title: 'Autonomous Energy Grid Startup Raises $28M Series A for Power Balancers',
    category: 'startups',
    importance_score: 7,
    published_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    source_names: ['TechCrunch', 'CleanVentures'],
    summary_short: 'CleanVentures leads oversubscribed round to deploy reinforcement-learning controllers that balance grid distribution during peak tariffs.'
  }
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigateRegister, onNavigateLogin }) => {
  const [previewStories, setPreviewStories] = useState<PublicPreviewStory[]>(STATIC_EXAMPLE_STORIES);
  const [isUsingFallback, setIsUsingFallback] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mockActiveTab, setMockActiveTab] = useState<'today' | 'markets' | 'ai' | 'startups'>('today');
  const [mockFilter, setMockFilter] = useState<'all' | 'watchlist' | 'importance7'>('all');
  const [activeScenarioIdx, setActiveScenarioIdx] = useState<number>(0);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [showContactModal, setShowContactModal] = useState<boolean>(false);
  const [contactEmail, setContactEmail] = useState<string>('');
  const [contactMessage, setContactMessage] = useState<string>('');
  const [contactSubmitted, setContactSubmitted] = useState<boolean>(false);
  const [contactSending, setContactSending] = useState<boolean>(false);
  const [contactError, setContactError] = useState<string | null>(null);

  // Fetch top preview stories from public endpoint
  useEffect(() => {
    let mounted = true;
    fetch('/api/public/preview')
      .then(res => {
        if (!res.ok) throw new Error('Preview fetch failed');
        return res.json();
      })
      .then(data => {
        if (!mounted) return;
        if (data.stories && data.stories.length > 0) {
          setPreviewStories(data.stories);
          setIsUsingFallback(false);
        } else {
          setPreviewStories(STATIC_EXAMPLE_STORIES);
          setIsUsingFallback(true);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setPreviewStories(STATIC_EXAMPLE_STORIES);
        setIsUsingFallback(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Smooth scroll handler for same-page anchors
  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
      targetEl.focus({ preventScroll: true });
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactMessage.trim()) return;

    setContactSending(true);
    setContactError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: contactEmail.trim(), message: contactMessage.trim() })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to submit inquiry');
      }
      setContactSubmitted(true);
      setContactMessage('');
      setContactEmail('');
      setTimeout(() => {
        setShowContactModal(false);
        setContactSubmitted(false);
      }, 3000);
    } catch (err: any) {
      setContactError(err.message || 'Failed to send message. Please try again.');
    } finally {
      setContactSending(false);
    }
  };

  // Filter preview stories based on mock tab/filter in hero preview
  const filteredMockStories = previewStories.filter(story => {
    if (mockFilter === 'importance7' && story.importance_score < 7) return false;
    if (mockActiveTab === 'today') return true;
    if (mockActiveTab === 'markets' && (story.category === 'markets' || story.category === 'business')) return true;
    if (mockActiveTab === 'ai' && (story.category === 'ai' || story.category === 'regulation')) return true;
    if (mockActiveTab === 'startups' && story.category === 'startups') return true;
    return true;
  });

  const activeScenario = OPPORTUNITY_SCENARIOS[activeScenarioIdx];

  return (
    <div className="min-h-screen bg-[#000000] text-[#EDEDED] font-sans antialiased selection:bg-[#C4E875] selection:text-black">
      {/* Accessible Skip-to-Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#C4E875] focus:text-black focus:font-mono focus:text-xs focus:rounded-md focus:outline-none"
      >
        Skip to main content
      </a>

      {/* ================= 1. MASTHEAD (Matching prebo.polsia.io) ================= */}
      <header
        className="border-b border-[#1c1c1c] bg-[#000000]/90 backdrop-blur-md sticky top-0 z-40 transition-colors"
        data-testid="landing-masthead"
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
          {/* Left Brand: Concentric circles icon + lowercase logotype */}
          <div className="flex items-center space-x-3">
            <a
              href="/"
              className="flex items-center focus-visible:outline-2 focus-visible:outline-[#C4E875] rounded py-1 px-1.5 -ml-1.5 transition-colors group"
              data-testid="landing-brand-wordmark"
              aria-label="Prebo Home"
            >
              <PreboLogo size={24} forceDark />
            </a>
          </div>

          {/* Desktop Navigation Links (Centered, clean sentence-case) */}
          <nav className="hidden md:flex items-center space-x-8 text-sm" aria-label="Landing Navigation">
            <a
              href="#how-it-works"
              onClick={(e) => handleAnchorClick(e, 'how-it-works')}
              className="text-[#8A8A8A] hover:text-[#EDEDED] transition-colors font-normal"
              data-testid="landing-nav-how-it-works"
            >
              Approach
            </a>
            <a
              href="#opportunity-radar"
              onClick={(e) => handleAnchorClick(e, 'opportunity-radar')}
              className="text-[#8A8A8A] hover:text-[#EDEDED] transition-colors font-normal"
            >
              Opportunity radar
            </a>
            <a
              href="#who-its-for"
              onClick={(e) => handleAnchorClick(e, 'who-its-for')}
              className="text-[#8A8A8A] hover:text-[#EDEDED] transition-colors font-normal"
            >
              Who it's for
            </a>
            <a
              href="#alerts"
              onClick={(e) => handleAnchorClick(e, 'alerts')}
              className="text-[#8A8A8A] hover:text-[#EDEDED] transition-colors font-normal"
              data-testid="landing-nav-alerts"
            >
              Alerts
            </a>
          </nav>

          {/* Right Action CTAs */}
          <div className="hidden md:flex items-center space-x-4">
            <button
              onClick={() => setShowContactModal(true)}
              className="border border-[#262626] hover:border-[#383838] rounded-full px-4 py-1.5 text-xs text-[#EDEDED] hover:text-white transition-all cursor-pointer font-sans"
            >
              Contact Prebo
            </button>
            <button
              onClick={onNavigateLogin}
              className="text-xs text-[#8A8A8A] hover:text-[#EDEDED] transition-colors font-medium px-2 py-1 cursor-pointer"
              data-testid="landing-nav-signin"
            >
              Sign in
            </button>
            <button
              onClick={onNavigateRegister}
              className="bg-[#C4E875] hover:bg-[#D2F865] text-black font-semibold text-xs rounded-full px-4 py-1.5 transition-all cursor-pointer flex items-center gap-1.5"
              data-testid="landing-nav-register"
            >
              <span>Get started</span>
              <span className="font-mono text-sm leading-none">↗</span>
            </button>
          </div>

          {/* Mobile Actions */}
          <div className="md:hidden flex items-center space-x-2">
            <button
              onClick={onNavigateLogin}
              className="font-mono text-xs text-[#C4E875] font-semibold px-2 py-1"
              data-testid="landing-mobile-signin"
            >
              Sign in
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="p-2 text-[#EDEDED] rounded-full focus-visible:outline-2 focus-visible:outline-[#C4E875]"
              data-testid="landing-mobile-menu-toggle"
            >
              {mobileMenuOpen ? <Icon name="close" size={20} /> : <Icon name="menu" size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Navigation Menu */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#1c1c1c] bg-[#080808] px-4 py-4 space-y-3" aria-label="Mobile Navigation Drawer">
            <a
              href="#how-it-works"
              onClick={(e) => handleAnchorClick(e, 'how-it-works')}
              className="block text-sm text-[#8A8A8A] hover:text-[#EDEDED] py-1.5"
            >
              Approach
            </a>
            <a
              href="#opportunity-radar"
              onClick={(e) => handleAnchorClick(e, 'opportunity-radar')}
              className="block text-sm text-[#8A8A8A] hover:text-[#EDEDED] py-1.5"
            >
              Opportunity radar
            </a>
            <a
              href="#who-its-for"
              onClick={(e) => handleAnchorClick(e, 'who-its-for')}
              className="block text-sm text-[#8A8A8A] hover:text-[#EDEDED] py-1.5"
            >
              Who it's for
            </a>
            <a
              href="#alerts"
              onClick={(e) => handleAnchorClick(e, 'alerts')}
              className="block text-sm text-[#8A8A8A] hover:text-[#EDEDED] py-1.5"
            >
              Alerts
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={onNavigateRegister}
                className="w-full text-center py-2.5 rounded-full bg-[#C4E875] text-black font-semibold text-xs hover:bg-[#D2F865] transition-colors"
              >
                Get started ↗
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowContactModal(true);
                }}
                className="w-full text-center py-2 rounded-full border border-[#242424] text-xs text-[#8A8A8A] hover:text-white"
              >
                Contact Prebo
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* ================= 2. HERO SECTION (Exact Copy from prebo.polsia.io) ================= */}
      <div className="relative border-b border-[#1c1c1c] bg-[#000000] overflow-hidden" data-testid="landing-hero-backdrop">
        {/* Subtle dot matrix grid background */}
        <div
          className="absolute inset-0 bg-[radial-gradient(#222222_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none"
          aria-hidden="true"
        />

        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-14 sm:pb-20 relative">
          <section aria-labelledby="hero-heading" className="space-y-12 sm:space-y-16" data-testid="landing-hero-section">
            
            {/* Top Eyebrow + Main Hero Headline */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-end">
              <div className="space-y-6 max-w-3xl">
                {/* Eyebrow: ● INTELLIGENCE, IN DEVELOPMENT */}
                <div className="inline-flex items-center space-x-2 text-[11px] font-mono tracking-widest text-[#8A8A8A] uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
                  <span>INTELLIGENCE, IN DEVELOPMENT</span>
                </div>

                {/* Main Headline: "See the signal. Find the opportunity." */}
                <h1
                  id="hero-heading"
                  className="text-5xl sm:text-6xl lg:text-7xl font-bold text-[#EDEDED] leading-[1.04] tracking-tight font-sans"
                  data-testid="landing-hero-headline"
                >
                  See the signal.<br />
                  Find the opportunity.
                </h1>

                {/* Subtitle */}
                <p className="text-base sm:text-lg text-[#8A8A8A] leading-relaxed max-w-2xl font-normal">
                  An AI-powered brief for news, markets, AI, and startup activity—built for people who need to spot what matters and decide what to do next.
                </p>

                {/* Primary & Secondary Action CTAs */}
                <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2">
                  <button
                    onClick={onNavigateRegister}
                    className="h-11 px-6 rounded-full bg-[#C4E875] hover:bg-[#D2F865] text-black font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-none"
                    data-testid="landing-hero-cta-register"
                  >
                    <span>Get started</span>
                    <span className="font-mono text-base">↗</span>
                  </button>

                  <a
                    href="#how-it-works"
                    onClick={(e) => handleAnchorClick(e, 'how-it-works')}
                    className="text-sm text-[#8A8A8A] hover:text-[#EDEDED] transition-colors cursor-pointer py-2 hover:underline underline-offset-4"
                    data-testid="landing-hero-cta-signin"
                  >
                    Explore the approach
                  </a>
                </div>
              </div>

              {/* Right Side Callout (from prebo.polsia.io hero) */}
              <div className="lg:border-l lg:border-[#1c1c1c] lg:pl-8 space-y-1 py-1">
                <div className="text-sm font-semibold text-[#C4E875]">
                  Act sooner.
                </div>
                <div className="text-xs text-[#8A8A8A] leading-relaxed">
                  For founders, investors and operators.
                </div>
              </div>
            </div>

            {/* ================= 2B. HERO INTERACTIVE BRIEF PREVIEW WINDOW (PREBO / DAILY BRIEF) ================= */}
            <div
              className="bg-[#0b0b0b] border border-[#222222] rounded-xl overflow-hidden shadow-2xl"
              data-testid="landing-front-page-panel"
            >
              {/* Top Window Bar */}
              <div className="px-5 py-3.5 border-b border-[#1c1c1c] bg-[#080808] flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2.5">
                  <div className="w-4 h-4 rounded-full border border-[#333333] flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
                  </div>
                  <span className="font-mono text-[11px] text-[#666666] tracking-wider uppercase">
                    PREBO / DAILY BRIEF
                  </span>
                  <span className="text-[#333333] hidden sm:inline">&bull;</span>
                  <span className="font-semibold text-[#EDEDED] hidden sm:inline">
                    A clearer read on what's moving
                  </span>
                </div>

                <div className="flex items-center space-x-2 font-mono text-[11px] text-[#777777]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
                  <span>Illustrative preview &bull; not live coverage</span>
                </div>
              </div>

              {/* 3-Column Interior Layout of Mockup */}
              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_280px] divide-y md:divide-y-0 md:divide-x divide-[#1c1c1c]">
                
                {/* Col 1: Left Rail ("YOUR BRIEF") */}
                <div className="p-4 space-y-5 bg-[#090909]">
                  <div className="space-y-2">
                    <span className="font-mono text-[10px] text-[#666666] uppercase tracking-wider block font-semibold">
                      YOUR BRIEF
                    </span>
                    <div className="space-y-1">
                      <button
                        onClick={() => setMockActiveTab('today')}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-center space-x-2 ${
                          mockActiveTab === 'today'
                            ? 'bg-[#181818] text-[#EDEDED] font-medium'
                            : 'text-[#8A8A8A] hover:text-[#EDEDED]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
                        <span>Today</span>
                      </button>
                      <button
                        onClick={() => setMockActiveTab('markets')}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                          mockActiveTab === 'markets'
                            ? 'bg-[#181818] text-[#EDEDED] font-medium'
                            : 'text-[#8A8A8A] hover:text-[#EDEDED]'
                        }`}
                      >
                        Markets &amp; business
                      </button>
                      <button
                        onClick={() => setMockActiveTab('ai')}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                          mockActiveTab === 'ai'
                            ? 'bg-[#181818] text-[#EDEDED] font-medium'
                            : 'text-[#8A8A8A] hover:text-[#EDEDED]'
                        }`}
                      >
                        AI &amp; technology
                      </button>
                      <button
                        onClick={() => setMockActiveTab('startups')}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                          mockActiveTab === 'startups'
                            ? 'bg-[#181818] text-[#EDEDED] font-medium'
                            : 'text-[#8A8A8A] hover:text-[#EDEDED]'
                        }`}
                      >
                        Startup activity
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#1c1c1c]">
                    <span className="font-mono text-[10px] text-[#666666] uppercase tracking-wider block font-semibold">
                      YOUR FILTERS
                    </span>
                    <div className="space-y-1">
                      <button
                        onClick={() => setMockFilter(mockFilter === 'watchlist' ? 'all' : 'watchlist')}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                          mockFilter === 'watchlist'
                            ? 'bg-[#181818] text-[#C4E875] font-medium'
                            : 'text-[#8A8A8A] hover:text-[#EDEDED]'
                        }`}
                      >
                        Watchlist
                      </button>
                      <button
                        onClick={() => setMockFilter(mockFilter === 'importance7' ? 'all' : 'importance7')}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                          mockFilter === 'importance7'
                            ? 'bg-[#181818] text-[#C4E875] font-medium'
                            : 'text-[#8A8A8A] hover:text-[#EDEDED]'
                        }`}
                      >
                        Importance 7+
                      </button>
                    </div>
                  </div>
                </div>

                {/* Col 2: Center Feed ("THE SIGNALS") */}
                <div className="p-5 sm:p-6 space-y-5 bg-[#0b0b0b]">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
                    <div>
                      <span className="font-mono text-[10px] text-[#666666] uppercase tracking-wider block font-semibold">
                        THE SIGNALS
                      </span>
                      <h3 className="text-sm font-semibold text-[#EDEDED] mt-0.5">
                        Worth a closer look
                      </h3>
                    </div>
                    <span className="text-[11px] text-[#666666]">
                      Duplicate coverage, merged
                    </span>
                  </div>

                  {/* Signals list */}
                  <div className="space-y-4">
                    {filteredMockStories.slice(0, 2).map((story) => (
                      <div
                        key={story.id}
                        className="p-4 rounded-lg bg-[#111111] border border-[#222222] hover:border-[#333333] transition-all space-y-2 cursor-pointer group"
                        data-testid="landing-preview-story-row"
                        onClick={onNavigateLogin}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <span className="font-mono text-[10px] text-[#C4E875] uppercase tracking-wider block font-semibold">
                              {story.category.toUpperCase()} &bull; EXAMPLE
                            </span>
                            <h4 className="text-sm font-semibold text-[#EDEDED] group-hover:text-white transition-colors leading-snug">
                              {story.title}
                            </h4>
                            <p className="text-xs text-[#8A8A8A] leading-relaxed">
                              {story.summary_short}
                            </p>
                          </div>

                          {/* Score Badge */}
                          <div className="flex-shrink-0 text-right pl-2">
                            <div className="text-lg font-bold font-mono text-[#C4E875]">
                              {story.importance_score} <span className="text-xs text-[#555555]">/ 10</span>
                            </div>
                            <span className="font-mono text-[9px] uppercase tracking-widest text-[#666666] block">
                              IMPORTANCE
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 text-center">
                    <button
                      onClick={onNavigateLogin}
                      className="text-xs text-[#8A8A8A] hover:text-[#C4E875] transition-colors inline-flex items-center gap-1.5 py-1"
                      data-testid="landing-front-page-signin-prompt"
                    >
                      <span>Sign in to read the full briefing and why it matters</span>
                      <span className="font-mono text-sm leading-none">↗</span>
                    </button>
                  </div>
                </div>

                {/* Col 3: Right Rail ("OPPORTUNITY RADAR") */}
                <div className="p-5 space-y-4 bg-[#090909]">
                  <span className="font-mono text-[10px] text-[#666666] uppercase tracking-wider block font-semibold">
                    OPPORTUNITY RADAR
                  </span>

                  <div className="p-4 rounded-lg bg-[#111111] border border-[#222222] space-y-2.5">
                    <span className="font-mono text-[10px] text-[#C4E875] uppercase tracking-wider block font-bold">
                      REGULATION SHIFT
                    </span>
                    <h4 className="text-sm font-semibold text-[#EDEDED] leading-snug">
                      A possible gap in compliance tooling
                    </h4>
                    <p className="text-xs text-[#8A8A8A] leading-relaxed">
                      Smaller suppliers may need a simpler way to prepare for new reporting rules.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#1c1c1c] text-[11px] font-mono text-[#555555] leading-relaxed">
                    Illustrative hypothesis &bull; not a live signal
                  </div>
                </div>

              </div>
            </div>

          </section>
        </div>
      </div>

      {/* ================= MAIN CONTENT ================= */}
      <main id="main-content" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-28">

        {/* ================= 3. TRUST STRIP ================= */}
        <section
          aria-label="Key facts"
          className="bg-[#0b0b0b] border border-[#1e1e1e] rounded-xl p-5"
          data-testid="landing-trust-strip"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center divide-y md:divide-y-0 md:divide-x divide-[#1e1e1e]">
            <div className="pt-3 md:pt-0 flex items-center justify-center space-x-2 text-xs text-[#EDEDED]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
              <span>Free public sources</span>
            </div>
            <div className="pt-3 md:pt-0 flex items-center justify-center space-x-2 text-xs text-[#EDEDED]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
              <span>AI summaries with why-it-matters</span>
            </div>
            <div className="pt-3 md:pt-0 flex items-center justify-center space-x-2 text-xs text-[#EDEDED]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
              <span>Alerts by email and WhatsApp</span>
            </div>
            <div className="pt-3 md:pt-0 flex items-center justify-center space-x-2 text-xs text-[#EDEDED]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C4E875]" />
              <span>Zero advertisements</span>
            </div>
          </div>
        </section>

        {/* ================= 4. SECTION 2: "Read the shift, not every story." ================= */}
        <section
          id="how-it-works"
          tabIndex={-1}
          aria-labelledby="how-it-works-heading"
          className="space-y-10 scroll-section outline-none"
          data-testid="landing-how-it-works"
        >
          <div className="space-y-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#8A8A8A] block">
              A BETTER WAY TO KEEP UP
            </span>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-baseline">
              <h2 id="how-it-works-heading" className="text-3xl sm:text-4xl font-bold text-[#EDEDED] font-sans tracking-tight leading-tight">
                Read the shift, not every story.
              </h2>
              <p className="text-sm text-[#8A8A8A] leading-relaxed font-sans">
                Prebo is being built to turn a crowded information stream into a short, useful brief. Its AI layer is planned to score each story for importance, explain why it matters, and surface a possible opening.
              </p>
            </div>
          </div>

          {/* 3-Column Feature Grid (01, 02, 03 in Chartreuse) */}
          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#1e1e1e] rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#1e1e1e] bg-[#0c0c0c]">
            {/* 01 */}
            <div className="p-8 bg-[#0b0b0b] space-y-4">
              <div className="font-mono text-xs font-bold text-[#C4E875]">
                01
              </div>
              <h3 className="text-base font-bold text-[#EDEDED] font-sans">
                Bring the signals together
              </h3>
              <p className="text-xs text-[#8A8A8A] leading-relaxed font-sans">
                News, markets, business trends, AI developments, and startup activity in one view.
              </p>
            </div>

            {/* 02 */}
            <div className="p-8 bg-[#0b0b0b] space-y-4">
              <div className="font-mono text-xs font-bold text-[#C4E875]">
                02
              </div>
              <h3 className="text-base font-bold text-[#EDEDED] font-sans">
                Separate weight from volume
              </h3>
              <p className="text-xs text-[#8A8A8A] leading-relaxed font-sans">
                Score each story for importance, explain the reason, and merge duplicate coverage into one signal.
              </p>
            </div>

            {/* 03 */}
            <div className="p-8 bg-[#0b0b0b] space-y-4">
              <div className="font-mono text-xs font-bold text-[#C4E875]">
                03
              </div>
              <h3 className="text-base font-bold text-[#EDEDED] font-sans">
                Turn context into a next question
              </h3>
              <p className="text-xs text-[#8A8A8A] leading-relaxed font-sans">
                Surface the possible market gap, funding move, regulation shift, or acquisition behind a story.
              </p>
            </div>
          </div>

          <div className="text-xs text-[#666666] pt-1">
            Designed for a two-minute read, not another long scroll.
          </div>
        </section>

        {/* ================= 5. SECTION 3: "Every signal leads to a better question." (Connected Node Diagram) ================= */}
        <section
          id="opportunity-radar"
          tabIndex={-1}
          aria-labelledby="opportunity-radar-heading"
          className="space-y-8 scroll-section outline-none pt-4"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            
            {/* Left Column: Heading and narrative */}
            <div className="space-y-4">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#8A8A8A] block">
                BEYOND THE HEADLINE
              </span>
              <h2 id="opportunity-radar-heading" className="text-3xl sm:text-4xl font-bold text-[#EDEDED] font-sans tracking-tight leading-tight">
                Every signal leads to a better question.
              </h2>
              <p className="text-sm text-[#8A8A8A] leading-relaxed font-sans">
                A story is a starting point. Opportunity Radar is designed to frame what might be changing for a business—and what could be worth exploring next.
              </p>

              {/* Interactive Scenario Switcher */}
              <div className="pt-4 flex flex-wrap gap-2">
                {OPPORTUNITY_SCENARIOS.map((scen, idx) => (
                  <button
                    key={scen.id}
                    onClick={() => setActiveScenarioIdx(idx)}
                    className={`px-3 py-1.5 rounded-full text-xs font-mono transition-all cursor-pointer ${
                      activeScenarioIdx === idx
                        ? 'bg-[#1b260b] text-[#C4E875] border border-[#C4E875]/40 font-semibold'
                        : 'border border-[#222222] text-[#8A8A8A] hover:text-[#EDEDED] hover:border-[#333333]'
                    }`}
                  >
                    {scen.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column: Connected Node Timeline Diagram Card (Matching screenshot) */}
            <div className="bg-[#0b0b0b] border border-[#222222] rounded-xl p-6 sm:p-7 space-y-6">
              <div className="font-mono text-[10px] text-[#666666] uppercase tracking-wider font-semibold">
                ILLUSTRATIVE SCENARIO &bull; NOT A LIVE STORY
              </div>

              {/* Vertical Connected Node Timeline */}
              <div className="space-y-6 relative pl-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-[#262626]">
                {/* Node 1: The Shift */}
                <div className="relative space-y-1">
                  <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full border border-[#444444] bg-[#0b0b0b]" />
                  <span className="font-mono text-[10px] text-[#8A8A8A] uppercase tracking-wider block font-semibold">
                    THE SHIFT
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-[#EDEDED] leading-relaxed">
                    {activeScenario.shift}
                  </p>
                </div>

                {/* Node 2: Why it matters */}
                <div className="relative space-y-1">
                  <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full border border-[#444444] bg-[#0b0b0b]" />
                  <span className="font-mono text-[10px] text-[#8A8A8A] uppercase tracking-wider block font-semibold">
                    WHY IT MATTERS
                  </span>
                  <p className="text-xs sm:text-sm text-[#8A8A8A] leading-relaxed">
                    {activeScenario.whyItMatters}
                  </p>
                </div>

                {/* Node 3: An opening to explore */}
                <div className="relative space-y-1">
                  <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full border border-[#C4E875] bg-[#0b0b0b]" />
                  <span className="font-mono text-[10px] text-[#C4E875] uppercase tracking-wider block font-bold">
                    AN OPENING TO EXPLORE
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-[#EDEDED] leading-relaxed">
                    {activeScenario.opening}
                  </p>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ================= 6. SECTION 4: "Keep the signal relevant to you." ================= */}
        <section
          id="what-you-get"
          tabIndex={-1}
          aria-labelledby="what-you-get-heading"
          className="space-y-8 scroll-section outline-none pt-4"
          data-testid="landing-what-you-get"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            
            {/* Left Column: Heading and narrative */}
            <div className="space-y-4">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#8A8A8A] block">
                YOUR BRIEF, YOUR RHYTHM
              </span>
              <h2 id="what-you-get-heading" className="text-3xl sm:text-4xl font-bold text-[#EDEDED] font-sans tracking-tight leading-tight">
                Keep the signal relevant to you.
              </h2>
              <p className="text-sm text-[#8A8A8A] leading-relaxed font-sans">
                The product plan includes controls for categories, watchlists, an importance threshold, quiet hours, and rate-limited alerts with instant or digest delivery.
              </p>
              <p className="text-xs text-[#666666] pt-1">
                Email alerts are planned. WhatsApp delivery is available via configured sandbox gateways.
              </p>
            </div>

            {/* Right Column: Stacked 5-Step List (01 through 05) */}
            <div className="divide-y divide-[#1e1e1e] border-y border-[#1e1e1e]">
              {PREFERENCES_STEPS.map((step, idx) => {
                const isSelected = activeStepIdx === idx;
                return (
                  <div
                    key={step.num}
                    onClick={() => setActiveStepIdx(idx)}
                    className="py-3.5 flex items-start gap-4 cursor-pointer group transition-colors"
                  >
                    <span className="font-mono text-xs font-bold text-[#C4E875] pt-0.5">
                      {step.num}
                    </span>
                    <div className="space-y-0.5 flex-1">
                      <h3 className="text-sm font-medium text-[#EDEDED] group-hover:text-white transition-colors">
                        {step.title}
                      </h3>
                      {isSelected && (
                        <p className="text-xs text-[#8A8A8A] pt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        </section>

        {/* ================= 7. SECTION 5: ALERT PREVIEW ================= */}
        <section
          id="alerts"
          tabIndex={-1}
          aria-labelledby="alert-preview-heading"
          className="space-y-8 scroll-section outline-none pt-4"
          data-testid="landing-alerts-preview"
        >
          <div className="space-y-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#8A8A8A] block">
              DISPATCH PREVIEW
            </span>
            <h2 id="alert-preview-heading" className="text-2xl sm:text-3xl font-bold text-[#EDEDED] font-sans">
              Alert preview
            </h2>
            <p className="text-sm text-[#8A8A8A] font-sans">
              How high-importance alerts arrive directly in your inbox or message client.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Sample Email Alert */}
            <div className="bg-[#0b0b0b] border border-[#222222] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
                <div className="flex items-center space-x-2 text-xs font-mono text-[#EDEDED] font-semibold">
                  <Icon name="mail" size={16} className="text-[#C4E875]" />
                  <span>// EMAIL_DISPATCH</span>
                </div>
                <span className="font-mono text-[10px] uppercase text-[#8A8A8A] bg-[#141414] px-2 py-0.5 rounded border border-[#222222]">
                  PREVIEW
                </span>
              </div>

              <div className="p-4 rounded-md bg-[#0e0e0e] border border-[#222222] space-y-3 font-sans">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold uppercase tracking-wider text-black bg-[#C4E875] px-2 py-0.5 rounded text-[10px]">
                    PREBO ALERT &bull; 9/10
                  </span>
                  <span className="text-[#8A8A8A] text-[11px]">08:02 UTC</span>
                </div>

                <h4 className="text-sm font-semibold text-[#EDEDED] leading-snug">
                  Tuning a Server for Benchmarking: Deterministic Tail Latency Isolation
                </h4>

                <p className="text-xs text-[#8A8A8A] leading-relaxed">
                  A systematic approach to eliminating CPU frequency scaling variance and isolating hardware interrupts across benchmark clusters.
                </p>

                <div className="p-2.5 bg-[#141414] border-l-2 border-[#C4E875] text-xs text-[#EDEDED]">
                  <strong className="font-semibold text-[#C4E875]">Why it matters: </strong>
                  Prevents engineering teams from misinterpreting scheduling jitter as architectural regressions.
                </div>

                <div className="pt-2 flex items-center justify-between font-mono text-[11px] text-[#8A8A8A]">
                  <span>Reported by 3 sources</span>
                  <span className="font-semibold text-[#C4E875]">Read Briefing on PREBO ↗</span>
                </div>
              </div>
            </div>

            {/* Sample WhatsApp Alert */}
            <div className="bg-[#0b0b0b] border border-[#222222] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
                <div className="flex items-center space-x-2 text-xs font-mono text-[#EDEDED] font-semibold">
                  <Icon name="chat" size={16} className="text-[#C4E875]" />
                  <span>// WHATSAPP_GATEWAY</span>
                </div>
                <span className="font-mono text-[10px] uppercase text-[#8A8A8A] bg-[#141414] px-2 py-0.5 rounded border border-[#222222]">
                  PREVIEW
                </span>
              </div>

              <div className="p-4 rounded-md bg-[#0e0e0e] border border-[#222222] space-y-3 font-sans">
                <div className="bg-[#141414] p-3.5 rounded border border-[#222222] space-y-2 font-mono text-xs">
                  <div className="font-bold text-[#C4E875]">
                    *PREBO ALERT [9/10]*
                  </div>
                  <p className="font-sans font-semibold text-[#EDEDED] text-xs">
                    Tuning a Server for Benchmarking
                  </p>
                  <p className="font-sans text-[11px] text-[#8A8A8A] italic">
                    _Eliminates measurement jitter across multi-socket test hosts._
                  </p>
                  <div className="text-[11px] text-[#C4E875] pt-1">
                    https://prebo.news/stories/tuning-benchmark
                  </div>
                </div>
                <p className="font-mono text-[11px] text-[#666666] text-center">
                  // Delivered via Twilio carrier gateway or direct webhook
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* ================= 8. SECTION 6: "Stay ahead without spending the day reading." (Made for Decisions in Motion) ================= */}
        <section
          id="who-its-for"
          tabIndex={-1}
          aria-labelledby="who-its-for-heading"
          className="space-y-10 scroll-section outline-none pt-4"
        >
          <div className="space-y-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#8A8A8A] block">
              MADE FOR DECISIONS IN MOTION
            </span>
            <h2 id="who-its-for-heading" className="text-3xl sm:text-4xl font-bold text-[#EDEDED] font-sans tracking-tight leading-tight max-w-xl">
              Stay ahead without spending the day reading.
            </h2>
          </div>

          {/* 3 Columns with hairline top border (matching screenshot) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#1e1e1e]">
            {/* Founders */}
            <div className="space-y-2.5">
              <h3 className="text-base font-bold text-[#EDEDED] font-sans">
                Founders
              </h3>
              <p className="text-xs text-[#8A8A8A] leading-relaxed font-sans">
                Notice shifts in customer needs, competitors, and the market around you.
              </p>
            </div>

            {/* Investors */}
            <div className="space-y-2.5">
              <h3 className="text-base font-bold text-[#EDEDED] font-sans">
                Investors
              </h3>
              <p className="text-xs text-[#8A8A8A] leading-relaxed font-sans">
                Keep a clearer view of funding, company moves, and emerging categories.
              </p>
            </div>

            {/* Operators */}
            <div className="space-y-2.5">
              <h3 className="text-base font-bold text-[#EDEDED] font-sans">
                Operators
              </h3>
              <p className="text-xs text-[#8A8A8A] leading-relaxed font-sans">
                Give your team more context for the decisions already on its plate.
              </p>
            </div>
          </div>
        </section>

        {/* ================= 9. SECTION 7: EDITORIAL INTEGRITY ================= */}
        <section
          aria-label="Editorial note and disclaimer"
          className="bg-[#0b0b0b] border border-[#1e1e1e] py-8 px-6 rounded-xl text-center"
          data-testid="landing-honesty-note"
        >
          <div className="max-w-2xl mx-auto space-y-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#666666]">
              EDITORIAL INTEGRITY
            </span>
            <blockquote className="text-sm sm:text-base font-normal text-[#8A8A8A] italic leading-relaxed font-sans">
              &ldquo;PREBO summarizes only what the source says. Scores are guidance, not advice, and nothing here is financial advice.&rdquo;
            </blockquote>
          </div>
        </section>

        {/* ================= 10. SECTION 8: "Make room for what's next." (Bottom CTA) ================= */}
        <section
          aria-labelledby="cta-heading"
          className="bg-[#0b0b0b] border border-[#1e1e1e] rounded-xl p-8 sm:p-14 flex flex-col md:flex-row md:items-end justify-between gap-8"
          data-testid="landing-cta-section"
        >
          <div className="space-y-2 max-w-xl">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#8A8A8A] block">
              A CLEARER DAY STARTS HERE
            </span>
            <h2 id="cta-heading" className="text-3xl sm:text-4xl font-bold text-[#EDEDED] tracking-tight">
              Make room for what's next.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => setShowContactModal(true)}
              className="text-sm text-[#C4E875] hover:underline font-mono inline-flex items-center gap-1.5 cursor-pointer py-2"
            >
              <span>Email Prebo</span>
              <span className="text-base leading-none">↗</span>
            </button>
            <button
              onClick={onNavigateRegister}
              className="h-11 px-6 rounded-full bg-[#C4E875] hover:bg-[#D2F865] text-black font-semibold text-xs transition-all cursor-pointer flex items-center gap-1.5"
              data-testid="landing-bottom-cta-register"
            >
              <span>Get started</span>
              <span className="font-mono text-sm leading-none">↗</span>
            </button>
            <button
              onClick={onNavigateLogin}
              className="text-xs text-[#8A8A8A] hover:text-[#EDEDED] px-3 py-2 cursor-pointer transition-colors"
              data-testid="landing-bottom-cta-signin"
            >
              Sign in &rarr;
            </button>
          </div>
        </section>

      </main>

      {/* ================= 11. FOOTER (Matching prebo.polsia.io) ================= */}
      <footer className="border-t border-[#1c1c1c] bg-[#000000] py-10 px-4 sm:px-6 lg:px-8 text-[#8A8A8A]" data-testid="landing-footer">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left: Logo */}
          <div className="flex items-center space-x-2">
            <PreboLogo size={18} forceDark />
          </div>

          {/* Center: Brand Tagline */}
          <div className="text-xs text-[#666666] text-center">
            See the signal. Find the opportunity. Act sooner.
          </div>

          {/* Right: Email & Copyright */}
          <div className="flex items-center space-x-6 text-xs text-[#666666]">
            <a href="mailto:prebo.execute2026@gmail.com" className="hover:text-[#EDEDED] transition-colors">
              prebo.execute2026@gmail.com
            </a>
            <span>&copy; {new Date().getFullYear()} prebo</span>
          </div>
        </div>
      </footer>

      {/* ================= 12. CONTACT PREBO MODAL ================= */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#0f0f0f] border border-[#242424] rounded-xl p-6 space-y-4 relative shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
              <div className="flex items-center space-x-2">
                <PreboLogo size={18} forceDark />
                <span className="text-xs font-mono uppercase tracking-widest text-[#8A8A8A]">// CONTACT</span>
              </div>
              <button
                onClick={() => setShowContactModal(false)}
                className="text-[#8A8A8A] hover:text-white p-1 rounded-full cursor-pointer"
                aria-label="Close contact dialog"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            {contactSubmitted ? (
              <div className="py-6 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-[#1b260b] text-[#C4E875] flex items-center justify-center mx-auto">
                  <Icon name="check" size={20} />
                </div>
                <h3 className="text-sm font-bold text-[#EDEDED]">Message Received</h3>
                <p className="text-xs text-[#8A8A8A] max-w-xs mx-auto">
                  Thank you. Your inquiry has been sent directly to <span className="text-[#C4E875]">prebo.execute2026@gmail.com</span>. We will respond shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#EDEDED]">Talk to Prebo</h3>
                  <p className="text-xs text-[#8A8A8A]">
                    Inquire about custom RSS integration, proprietary watchlists, or team intelligence feeds.
                  </p>
                </div>

                {contactError && (
                  <div className="p-2.5 rounded-lg bg-red-950/50 border border-red-500/30 text-xs text-red-300">
                    {contactError}
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-mono text-[#8A8A8A] mb-1">YOUR EMAIL</label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="founder@venture.com"
                      className="w-full bg-[#161616] border border-[#242424] rounded-lg px-3 py-2 text-xs text-[#EDEDED] placeholder:text-[#555555] focus:border-[#C4E875] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-[#8A8A8A] mb-1">INQUIRY / SECTOR INTEREST</label>
                    <textarea
                      required
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us what market shifts or regulatory dockets you need tracked..."
                      className="w-full bg-[#161616] border border-[#242424] rounded-lg p-3 text-xs text-[#EDEDED] placeholder:text-[#555555] focus:border-[#C4E875] focus:outline-none resize-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <a
                    href="mailto:prebo.execute2026@gmail.com"
                    className="text-xs font-mono text-[#8A8A8A] hover:text-[#C4E875]"
                  >
                    Direct: prebo.execute2026@gmail.com ↗
                  </a>
                  <button
                    type="submit"
                    disabled={contactSending}
                    className="px-5 py-2 rounded-full bg-[#C4E875] text-black font-semibold text-xs hover:bg-[#D2F865] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {contactSending ? 'Sending...' : 'Send message'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
