import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Icon } from './ui/Icon';
import { PreboLogo } from './ui/PreboLogo';

interface HeaderProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  isLiveConnected?: boolean;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

/**
 * Material Design 3 Top App Bar
 * Heights: 64dp on expanded/medium, 56dp on compact
 * Elevation: Surface at rest, surface-container on scroll (tonal, not shadow)
 */
export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigate,
  isLiveConnected = true,
  searchQuery = '',
  onSearchChange,
}) => {
  const { user, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('prebo_theme');
    if (saved === 'light' || saved === 'dark') {
      return saved === 'dark';
    }
    const attr = document.documentElement.getAttribute('data-theme');
    return attr !== 'light';
  });

  useEffect(() => {
    const theme = isDark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('prebo_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
        isScrolled
          ? 'bg-surface/95 backdrop-blur-md border-outline-variant shadow-xs'
          : 'bg-surface/90 backdrop-blur-md border-outline-variant/80'
      }`}
      data-testid="global-header"
    >
      <div className="max-w-[1600px] mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1.5 sm:gap-4">
          {/* Brand Wordmark: lowercase tight-kerning logotype */}
          <div className="flex items-center flex-shrink-0">
            <button
              onClick={() => onNavigate('dashboard')}
              className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-primary rounded-full px-1 sm:px-2 py-1"
              data-testid="brand-wordmark-link"
              aria-label="PREBO Home"
            >
              <div className="flex items-center">
                <PreboLogo size={20} />
              </div>
            </button>
          </div>

          {/* Header Search Bar Container */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (activeTab !== 'dashboard') {
                onNavigate('dashboard');
              }
            }}
            className="hidden md:block flex-1 max-w-xs sm:max-w-sm md:max-w-md mx-1 sm:mx-3"
            role="search"
            aria-label="Header story search"
          >
            <div className="relative flex items-center h-9 sm:h-10 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/30 transition-all">
              <Icon name="search" size={16} className="text-on-surface-variant mr-2 flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange?.(e.target.value);
                  if (activeTab !== 'dashboard') {
                    onNavigate('dashboard');
                  }
                }}
                placeholder="Search stories by title or content..."
                className="w-full bg-transparent font-sans text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none text-xs sm:text-sm"
                data-testid="header-search-input"
                aria-label="Search stories by title or content"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  className="text-on-surface-variant hover:text-on-surface p-1 rounded-full transition-colors flex-shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
                  aria-label="Clear search"
                  data-testid="header-search-clear"
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
          </form>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-0.5 sm:gap-1.5 shrink-0" aria-label="Main Navigation">
            <button
              onClick={() => onNavigate('dashboard')}
              aria-label="Briefing"
              className={`relative inline-flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-9 sm:px-3.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary select-none ${
                activeTab === 'dashboard'
                  ? 'bg-primary-container text-on-primary-container border border-primary/40 font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              data-testid="nav-briefing"
            >
              <Icon name="explore" size={15} filled={activeTab === 'dashboard'} className={activeTab === 'dashboard' ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="hidden sm:inline">Briefing</span>
            </button>

            <button
              onClick={() => onNavigate('opportunities')}
              aria-label="Opportunities"
              className={`relative inline-flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-9 sm:px-3.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary select-none ${
                activeTab === 'opportunities'
                  ? 'bg-primary-container text-on-primary-container border border-primary/40 font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              data-testid="nav-opportunities"
            >
              <Icon name="bolt" size={15} filled={activeTab === 'opportunities'} className={activeTab === 'opportunities' ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="hidden sm:inline">Opportunities</span>
            </button>

            <button
              onClick={() => onNavigate('whatsapp')}
              aria-label="WhatsApp AI"
              className={`relative inline-flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-9 sm:px-3.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary select-none ${
                activeTab === 'whatsapp'
                  ? 'bg-primary-container text-on-primary-container border border-primary/40 font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              data-testid="nav-whatsapp"
            >
              <Icon name="chat" size={15} filled={activeTab === 'whatsapp'} className={activeTab === 'whatsapp' ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="hidden lg:inline">WhatsApp AI</span>
            </button>

            <button
              onClick={() => onNavigate('alerts')}
              aria-label="Alerts"
              className={`relative inline-flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-9 sm:px-3.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary select-none ${
                activeTab === 'alerts'
                  ? 'bg-primary-container text-on-primary-container border border-primary/40 font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              data-testid="nav-alerts"
            >
              <Icon name="notifications" size={15} filled={activeTab === 'alerts'} className={activeTab === 'alerts' ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="hidden sm:inline">Alerts</span>
            </button>

            <button
              onClick={() => onNavigate('settings')}
              aria-label="Settings"
              className={`relative inline-flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-9 sm:px-3.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary select-none ${
                activeTab === 'settings'
                  ? 'bg-primary-container text-on-primary-container border border-primary/40 font-bold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              data-testid="nav-settings"
            >
              <Icon name="settings" size={15} filled={activeTab === 'settings'} className={activeTab === 'settings' ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </nav>

          {/* Right Action / Auth Status & Theme Toggle */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {/* Live SSE Indicator */}
            <div
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant font-mono text-[10px]"
              title={isLiveConnected ? 'Real-time stream active' : 'Offline / Polling active'}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLiveConnected ? 'bg-primary' : 'bg-error'
                }`}
              />
              <span className="font-bold tracking-wider text-primary">LIVE</span>
            </div>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              data-testid="theme-toggle-btn"
              className="w-7 h-7 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container border border-transparent hover:border-outline-variant transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Icon name={isDark ? 'light_mode' : 'dark_mode'} size={17} />
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary-container text-on-primary-container border border-primary/40 flex items-center justify-center font-mono text-xs font-bold select-none"
                  title={user.display_name}
                >
                  {user.display_name?.slice(0, 2).toUpperCase() || 'U'}
                </div>
                <button
                  onClick={() => logout()}
                  className="hidden sm:inline-flex items-center h-8 sm:h-9 px-3 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline font-mono text-xs whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                  data-testid="btn-logout"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate('login')}
                className="inline-flex items-center h-7 sm:h-9 px-2 sm:px-4 rounded-full border border-outline hover:border-primary text-on-surface hover:text-primary font-mono text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                data-testid="btn-login-nav"
              >
                Sign In <span className="hidden sm:inline ml-1">↗</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
