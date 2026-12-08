import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { Dashboard } from './pages/Dashboard';
import { StoryDetail } from './pages/StoryDetail';
import { SubmitSolution } from './pages/SubmitSolution';
import { Opportunities } from './pages/Opportunities';
import { WhatsAppHub } from './pages/WhatsAppHub';
import { Alerts } from './pages/Alerts';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { LandingPage } from './pages/LandingPage';
import { parseRoute, buildRouteUrl, DEFAULT_STORY_ID } from './utils/router';

function AppContent() {
  const { user, loading } = useAuth();

  // Route state
  const [currentView, setCurrentView] = useState<string>('checking');
  const [selectedStoryId, setSelectedStoryId] = useState<string>(DEFAULT_STORY_ID);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sync state with browser URL and handle silent auth redirect & popstate navigation
  useEffect(() => {
    if (loading) return;

    const syncRouteWithUrl = () => {
      const parsed = parseRoute(
        window.location.pathname,
        !!user,
        selectedStoryId,
        window.location.hash
      );

      setCurrentView(parsed.view);
      if (parsed.storyId) {
        setSelectedStoryId(parsed.storyId);
      }

      if (parsed.redirect) {
        window.history.replaceState({}, '', parsed.redirect + (parsed.hash || ''));
      }
    };

    syncRouteWithUrl();
    window.addEventListener('popstate', syncRouteWithUrl);
    return () => window.removeEventListener('popstate', syncRouteWithUrl);
  }, [loading, user]);

  const navigateTo = (view: string, storyId?: string, replaceHistory = false, hash?: string) => {
    const targetStoryId = storyId || selectedStoryId || DEFAULT_STORY_ID;
    setCurrentView(view);
    if (targetStoryId) {
      setSelectedStoryId(targetStoryId);
    }

    const newPath = buildRouteUrl(view, storyId, selectedStoryId, hash);

    if (replaceHistory) {
      window.history.replaceState({}, '', newPath);
    } else {
      window.history.pushState({}, '', newPath);
    }

    // Scroll handling: if returning to a story anchor like #reviews, scroll smoothly to target
    if (hash && (view === 'story' || view === 'submit-solution')) {
      setTimeout(() => {
        const targetId = hash.replace(/^#/, '');
        const elem = document.getElementById(targetId);
        if (elem) {
          elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  // While checking auth on initial visit to '/', show blank surface screen (no flash of landing content)
  if (loading || currentView === 'checking') {
    return (
      <div
        className="min-h-screen bg-surface"
        data-testid="silent-auth-check"
        aria-busy="true"
        aria-label="Checking session"
      />
    );
  }

  // Public Landing Page view at '/'
  if (currentView === 'landing') {
    return (
      <LandingPage
        onNavigateRegister={() => navigateTo('register')}
        onNavigateLogin={() => navigateTo('login')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface" data-testid="prebo-app">
      {/* Global Header is preserved across all application views */}
      <Header
        activeTab={currentView}
        onNavigate={(tab) => navigateTo(tab)}
        isLiveConnected={isLiveConnected}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (currentView !== 'dashboard') {
            navigateTo('dashboard');
          }
        }}
      />

      <div className="flex-1">
        {currentView === 'dashboard' && (
          <Dashboard
            onOpenStory={(id) => navigateTo('story', id)}
            onNavigateTab={(tab) => navigateTo(tab)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}

        {currentView === 'story' && (
          <StoryDetail
            storyId={selectedStoryId}
            onBack={() => navigateTo('dashboard')}
            onSubmitSolution={(id) => navigateTo('submit-solution', id)}
          />
        )}

        {currentView === 'submit-solution' && (
          <SubmitSolution
            storyId={selectedStoryId}
            onReturnToStory={() => navigateTo('story', selectedStoryId, false, '#reviews')}
          />
        )}

        {currentView === 'opportunities' && (
          <Opportunities
            onOpenStory={(id) => navigateTo('story', id)}
          />
        )}

        {currentView === 'whatsapp' && (
          <WhatsAppHub
            onOpenStory={(id) => navigateTo('story', id)}
          />
        )}

        {currentView === 'alerts' && (
          <Alerts onOpenWhatsAppHub={() => navigateTo('whatsapp')} />
        )}

        {currentView === 'settings' && (
          <Settings />
        )}

        {currentView === 'login' && (
          <Login
            onSuccess={() => navigateTo('dashboard')}
            onNavigateRegister={() => navigateTo('register')}
          />
        )}

        {currentView === 'register' && (
          <Register
            onSuccess={() => navigateTo('dashboard')}
            onNavigateLogin={() => navigateTo('login')}
          />
        )}
      </div>

      {/* Global Material Design 3 Footer */}
      <footer className="border-t border-outline-variant/40 bg-surface-container-low py-6 px-4 sm:px-6 lg:px-8 m3-body-small text-on-surface-variant">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-sans font-bold text-on-surface uppercase tracking-tight">PREBO</span>
            <span>&bull;</span>
            <span>Global Intelligence &amp; Opportunity Tracking</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Material Design 3 Architecture</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
