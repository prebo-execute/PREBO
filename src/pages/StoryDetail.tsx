import React, { useEffect, useState } from 'react';
import { StoryCluster, StoryComment, StorySolution } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Icon,
  Button,
  Chip,
  ImportanceBadge,
  OpportunityBadge,
  Dialog,
} from '../components/ui';

interface StoryDetailProps {
  storyId: string;
  onBack: () => void;
  onSubmitSolution: (storyId: string) => void;
}

export const StoryDetail: React.FC<StoryDetailProps> = ({ storyId, onBack, onSubmitSolution }) => {
  const { user } = useAuth();
  const [story, setStory] = useState<StoryCluster | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Engagement state
  const [userLiked, setUserLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingsCount, setRatingsCount] = useState(0);
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  // Community solutions
  const [solutions, setSolutions] = useState<StorySolution[]>([]);
  const [activeSolutionModal, setActiveSolutionModal] = useState<StorySolution | null>(null);

  // Image load state
  const [imageFailed, setImageFailed] = useState(false);

  // Active section tracking
  const navItems = [
    { id: 'title', label: 'Title' },
    { id: 'reference', label: 'Reference' },
    { id: 'summary', label: 'Summary' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'links', label: 'Links' },
  ];
  const [activeSection, setActiveSection] = useState<string>('title');

  // Load story data
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setImageFailed(false);

    api
      .getStory(storyId)
      .then((res) => {
        if (!mounted) return;
        const s = res.story;
        setStory(s);
        if (s.engagement) {
          setUserLiked(s.engagement.userLiked);
          setLikesCount(s.engagement.likesCount);
          setUserRating(s.engagement.userRating);
          setAverageRating(s.engagement.averageRating);
          setRatingsCount(s.engagement.ratingsCount);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message || 'Failed to load story briefing');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    api
      .getComments(storyId)
      .then((res) => {
        if (mounted) setComments(res.comments);
      })
      .catch(() => {});

    api
      .getSolutions(storyId)
      .then((res) => {
        if (mounted) setSolutions(res.solutions);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [storyId]);

  // IntersectionObserver for active-section tracking
  useEffect(() => {
    const sectionIds = ['title', 'reference', 'summary', 'links', 'reviews'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          const topVisible = visible.reduce((prev, current) => {
            return prev.boundingClientRect.top < current.boundingClientRect.top ? prev : current;
          });
          setActiveSection(topVisible.target.id);
        }
      },
      {
        rootMargin: '-15% 0px -60% 0px',
        threshold: [0, 0.2, 0.5, 1.0],
      }
    );

    elements.forEach((el) => observer.observe(el));

    const handleScrollBottom = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 50) {
        setActiveSection('reviews');
      }
    };
    window.addEventListener('scroll', handleScrollBottom, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollBottom);
    };
  }, [story, loading]);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      targetElement.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      setActiveSection(targetId);
      targetElement.focus({ preventScroll: true });
    }
  };

  const handleLike = async () => {
    if (!story) return;
    const nextState = !userLiked;
    setUserLiked(nextState);
    setLikesCount((prev) => (nextState ? prev + 1 : Math.max(0, prev - 1)));

    try {
      await api.toggleLike(story.id, nextState);
    } catch {
      setUserLiked(!nextState);
      setLikesCount((prev) => (nextState ? Math.max(0, prev - 1) : prev + 1));
    }
  };

  const handleRate = async (rating: number) => {
    if (!story) return;
    const prevRating = userRating;
    setUserRating(rating);

    try {
      const res = await api.setRating(story.id, rating);
      setAverageRating(res.averageRating);
      setRatingsCount(res.count);
    } catch {
      setUserRating(prevRating);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !story || !commentInput.trim() || postingComment) return;

    setPostingComment(true);
    setCommentError(null);

    try {
      const res = await api.postComment(story.id, commentInput.trim());
      setComments((prev) => [...prev, res.comment]);
      setCommentInput('');
    } catch (err: any) {
      setCommentError(err.message || 'Failed to post comment');
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface p-8 max-w-7xl mx-auto space-y-6" data-testid="story-detail-loading">
        <div className="h-6 w-36 rounded bg-surface-container-highest animate-pulse" />
        <div className="h-10 w-2/3 rounded bg-surface-container-highest animate-pulse" />
        <div className="h-64 rounded-[12px] bg-surface-container-low border border-outline-variant/30 animate-pulse" />
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6" data-testid="story-detail-error">
        <div className="rounded-[16px] bg-surface-container-low border border-outline-variant/40 p-8 max-w-md text-center space-y-4">
          <Icon name="error" size={36} filled className="text-error mx-auto" />
          <h2 className="m3-title-large text-on-surface font-semibold">Failed to Load Briefing</h2>
          <p className="m3-body-medium text-on-surface-variant">{error || 'Story not found.'}</p>
          <Button variant="filled" onClick={onBack}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const hasValidImage = Boolean(story.image_url && !imageFailed);

  return (
    <div className="min-h-screen bg-surface text-on-surface" data-testid="story-detail-page">
      {/* Top Bar Subheader: Story Heading & Back Link */}
      <div className="border-b border-outline-variant/40 bg-surface-container-low/95 sticky top-14 sm:top-16 z-30 py-2.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 m3-label-large font-medium text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-3 focus-visible:outline-primary rounded-full px-2 py-1"
              data-testid="story-back-link"
              aria-label="Back to briefing"
            >
              <Icon name="arrow_back" size={18} />
              <span>Back to briefing</span>
            </button>
            <span className="text-outline-variant">&bull;</span>
            <span className="m3-label-small uppercase tracking-widest text-on-surface font-bold">
              Story Briefing
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="m3-label-small uppercase tracking-wider font-bold text-primary">
              {story.category}
            </span>
            <ImportanceBadge score={story.importance} />
          </div>
        </div>
      </div>

      {/* Mobile/Tablet Horizontal Anchor Chips */}
      <div className="lg:hidden sticky top-26 z-20 bg-surface-container border-b border-outline-variant/40 px-4 py-2 overflow-x-auto no-scrollbar">
        <nav aria-label="On this page (Mobile)" className="flex items-center gap-2">
          <span className="m3-label-small font-bold text-on-surface-variant uppercase tracking-wider pr-1">
            Sections:
          </span>
          {navItems.map((item) => {
            const isCurrent = activeSection === item.id;
            return (
              <Chip
                key={item.id}
                selected={isCurrent}
                onClick={(e: any) => handleAnchorClick(e, item.id)}
                aria-current={isCurrent ? 'true' : undefined}
                data-testid={`mobile-anchor-${item.id}`}
              >
                {item.label}
              </Chip>
            );
          })}
        </nav>
      </div>

      {/* Three Columns Container on Desktop */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_300px] gap-8 items-start">

          {/* ================= COLUMN 1: LEFT STICKY "ON THIS PAGE" ================= */}
          <aside className="hidden lg:block sticky top-32 z-10" aria-label="Table of contents">
            <div className="rounded-[16px] bg-surface-container-low border border-outline-variant/30 p-3.5 flex flex-col gap-1">
              <h4 className="m3-label-small font-bold uppercase tracking-wider text-on-surface-variant px-3 py-1.5 border-b border-outline-variant/30 mb-1">
                On this page
              </h4>
              <nav aria-label="On this page" className="flex flex-col gap-0.5">
                {navItems.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => handleAnchorClick(e, item.id)}
                      aria-current={isActive ? 'true' : undefined}
                      className={`h-12 px-4 rounded-full m3-label-large transition-colors flex items-center state-layer focus-visible:outline-3 focus-visible:outline-primary ${
                        isActive
                          ? 'bg-secondary-container text-on-secondary-container font-semibold'
                          : 'text-on-surface-variant hover:bg-on-surface-variant/[0.08]'
                      }`}
                      data-testid={`story-nav-link-${item.id}`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>

              {/* Quick Metadata Box */}
              <div className="mt-4 pt-3 border-t border-outline-variant/30 m3-body-small text-on-surface-variant space-y-1.5 px-3">
                <div>
                  <span className="font-semibold text-on-surface">Category: </span>
                  <span className="capitalize">{story.category}</span>
                </div>
                <div>
                  <span className="font-semibold text-on-surface">Urgency: </span>
                  <span className="capitalize">{story.urgency}</span>
                </div>
                <div>
                  <span className="font-semibold text-on-surface">Clusters: </span>
                  <span>{story.sources.length} outlets</span>
                </div>
              </div>
            </div>
          </aside>

          {/* ================= COLUMN 2: CENTER MAIN CONTENT ================= */}
          <main className="min-w-0 max-w-3xl space-y-12 lg:border-l lg:border-r border-outline-variant/30 lg:px-8">

            {/* Mobile Image: Rendered only near top of intro if valid image exists */}
            {hasValidImage && (
              <div className="lg:hidden rounded-[12px] overflow-hidden border border-outline-variant/40 bg-surface-container-low p-2">
                <img
                  src={story.image_url!}
                  alt={story.title}
                  loading="lazy"
                  onError={() => setImageFailed(true)}
                  className="w-full h-auto object-cover rounded-[8px] aspect-video"
                />
              </div>
            )}

            {/* 1. TITLE BLOCK (id="title") */}
            <section id="title" tabIndex={-1} className="scroll-section outline-none space-y-4" data-testid="section-title">
              <div className="flex flex-wrap items-center gap-2 m3-label-medium text-on-surface-variant">
                <span className="font-bold uppercase tracking-wider text-primary">
                  {story.category}
                </span>
                <span>&bull;</span>
                <span>
                  {new Date(story.published_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span>&bull;</span>
                <span className="bg-surface-container-high px-2.5 py-0.5 rounded-full text-on-surface font-medium border border-outline-variant/40">
                  Primary: {story.sources[0]?.name || 'Newswire'}
                </span>
              </div>

              <h1 className="m3-headline-large font-bold text-on-surface leading-tight" data-testid="story-detail-headline">
                {story.title}
              </h1>

              {story.dek && (
                <p className="m3-body-large text-on-surface-variant leading-relaxed pl-3 border-l-2 border-primary" data-testid="story-detail-dek">
                  {story.dek}
                </p>
              )}

              {/* M3 Filled Tonal Button with external link icon */}
              <div className="pt-2">
                <a
                  href={story.reference_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-secondary-container text-on-secondary-container m3-label-large font-medium hover:shadow-sm transition-all focus-visible:outline-3 focus-visible:outline-primary"
                  data-testid="story-read-original-link"
                >
                  <span>Read original source</span>
                  <Icon name="open_in_new" size={16} />
                </a>
              </div>
            </section>

            {/* 2. REFERENCE BLOCK (id="reference") */}
            <section id="reference" tabIndex={-1} className="scroll-section outline-none pt-8 border-t border-outline-variant/40 space-y-3" data-testid="section-reference">
              <h3 className="m3-title-medium text-on-surface font-semibold">
                Reference
              </h3>
              <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/40 space-y-2 m3-body-small">
                <div className="flex flex-wrap items-center justify-between text-on-surface-variant gap-2">
                  <span className="font-semibold text-on-surface">Attribution: {story.sources[0]?.name || 'Editorial Reference'}</span>
                  <span>Published: {new Date(story.published_at).toUTCString()}</span>
                </div>
                <div className="break-all flex items-center gap-1.5">
                  <Icon name="open_in_new" size={16} className="text-primary flex-shrink-0" />
                  <a
                    href={story.reference_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-mono text-xs"
                  >
                    {story.reference_url}
                  </a>
                </div>
              </div>
            </section>

            {/* 3. SUMMARY BLOCK (id="summary") */}
            <section id="summary" tabIndex={-1} className="scroll-section outline-none pt-8 border-t border-outline-variant/40 space-y-4" data-testid="section-summary">
              <div className="flex items-center justify-between">
                <h3 className="m3-title-medium text-on-surface font-semibold">
                  Summary
                </h3>
                <span className="inline-flex items-center gap-1 m3-label-small text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                  <Icon name="bolt" size={14} className="text-primary" />
                  <span>Synthesized Briefing</span>
                </span>
              </div>

              {/* Main Summary Body */}
              <div className="space-y-4 m3-body-large text-on-surface leading-relaxed max-w-[75ch]">
                {story.summary.split('\n\n').map((paragraph, idx) => (
                  <p key={idx} className="leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Tonal Container "Why It Matters" (secondary-container, 12dp) */}
              <div className="my-6 p-4 rounded-[12px] bg-secondary-container/60 border border-outline-variant/30 text-on-secondary-container space-y-1">
                <h4 className="m3-title-small font-bold text-on-surface">
                  Why it matters
                </h4>
                <p className="m3-body-medium leading-relaxed">
                  {story.why_it_matters}
                </p>
              </div>

              {/* Tags / Entities as assist chips */}
              {story.tags && story.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2">
                  <span className="m3-label-medium text-on-surface-variant font-medium mr-1">Entities:</span>
                  {story.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-[8px] bg-surface-container-high border border-outline-variant/40 text-on-surface m3-label-small"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* 4. RELATED LINKS BLOCK (id="links") */}
            <section id="links" tabIndex={-1} className="scroll-section outline-none pt-8 border-t border-outline-variant/40 space-y-3" data-testid="section-links">
              <h3 className="m3-title-medium text-on-surface font-semibold">
                Related links
              </h3>
              <div className="rounded-[12px] bg-surface-container-low border border-outline-variant/40 divide-y divide-outline-variant/30 overflow-hidden">
                {story.related_links && story.related_links.length > 0 ? (
                  story.related_links.map((link, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between hover:bg-surface-container transition-colors">
                      <div className="pr-4">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="m3-body-medium font-medium text-primary hover:underline"
                        >
                          {link.title}
                        </a>
                        <span className="block m3-label-small text-on-surface-variant mt-0.5">{link.source}</span>
                      </div>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:text-primary/80 p-2"
                        aria-label={`Open ${link.title}`}
                      >
                        <Icon name="open_in_new" size={18} />
                      </a>
                    </div>
                  ))
                ) : (
                  <div className="p-4 m3-body-small text-on-surface-variant italic">
                    No additional related links cataloged for this cluster.
                  </div>
                )}
              </div>
            </section>

            {/* 5. REVIEWS & DISCUSSION BLOCK (id="reviews") */}
            <section id="reviews" tabIndex={-1} className="scroll-section outline-none pt-8 border-t border-outline-variant/40 space-y-6" data-testid="section-reviews">
              <h3 className="m3-title-medium text-on-surface font-semibold">
                Reviews &amp; discussion
              </h3>

              {/* Engagement Toolbar: Like button & Star rating */}
              <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/40 flex flex-wrap items-center justify-between gap-4">
                {/* Like Button */}
                <button
                  onClick={handleLike}
                  className={`inline-flex items-center gap-2 h-10 px-4 rounded-full m3-label-large font-medium transition-colors state-layer focus-visible:outline-3 focus-visible:outline-primary ${
                    userLiked
                      ? 'bg-primary text-on-primary'
                      : 'border border-outline text-on-surface hover:bg-on-surface/[0.08]'
                  }`}
                  data-testid="story-like-button"
                  aria-label={userLiked ? 'Unlike story' : 'Like story'}
                >
                  <Icon name="thumb_up" size={18} filled={userLiked} />
                  <span>{userLiked ? 'Liked' : 'Like'}</span>
                  <span className="border-l border-current/40 pl-2">{likesCount}</span>
                </button>

                {/* Rating Stars (1-5) */}
                <div className="flex items-center gap-2 m3-body-small">
                  <span className="text-on-surface-variant font-medium">Your Rating:</span>
                  <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rate this story 1 to 5 stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => handleRate(star)}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center text-tertiary hover:bg-tertiary-container/30 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                        aria-label={`Rate ${star} stars`}
                        data-testid={`rating-star-${star}`}
                      >
                        <Icon
                          name={(userRating || 0) >= star ? 'star' : 'star_outline'}
                          size={20}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="m3-label-small text-on-surface-variant ml-1">
                    (Avg: {averageRating} &bull; {ratingsCount} reviews)
                  </span>
                </div>
              </div>

              {/* Comments Section */}
              <div className="space-y-4">
                <h4 className="m3-title-small font-bold text-on-surface-variant">
                  Comments ({comments.length})
                </h4>

                {/* Post Comment Input */}
                <form onSubmit={handlePostComment} className="space-y-2">
                  <textarea
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder={user ? 'Add to the discussion (plain text only)...' : 'Sign in to post a comment'}
                    rows={3}
                    disabled={!user || postingComment}
                    className="w-full p-3.5 rounded-[4px] m3-body-medium bg-surface border border-outline text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                    data-testid="comment-input"
                  />
                  {commentError && (
                    <div className="flex items-center gap-1.5 text-error m3-body-small">
                      <Icon name="error" size={16} filled />
                      <span>{commentError}</span>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="filled"
                      disabled={!user || postingComment || !commentInput.trim()}
                      data-testid="comment-post-button"
                    >
                      {postingComment ? 'Posting...' : 'Post Comment'}
                    </Button>
                  </div>
                </form>

                {/* Comment List */}
                <div className="divide-y divide-outline-variant/30 rounded-[12px] bg-surface-container-low border border-outline-variant/40 overflow-hidden">
                  {comments.length > 0 ? (
                    comments.map((comment) => (
                      <div key={comment.id} className="p-4 space-y-1.5" data-testid="comment-item">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center m3-label-medium font-bold uppercase">
                              {comment.display_name.slice(0, 2)}
                            </div>
                            <span className="m3-label-large font-bold text-on-surface">{comment.display_name}</span>
                          </div>
                          <span className="m3-label-small text-on-surface-variant">
                            {new Date(comment.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="m3-body-medium text-on-surface-variant whitespace-pre-wrap leading-relaxed pl-10">
                          {comment.body}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center m3-body-small text-on-surface-variant">
                      No comments yet. Be the first to share an insight.
                    </div>
                  )}
                </div>
              </div>

              {/* Community Solutions Subsection */}
              <div className="rounded-[16px] bg-surface-container-low border border-outline-variant/40 p-5 sm:p-6 space-y-5" data-testid="community-solutions-container">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
                  <div>
                    <h4 className="m3-title-medium font-bold text-on-surface">
                      Community Solutions
                    </h4>
                    <p className="m3-body-small text-on-surface-variant mt-0.5">
                      Peer-reviewed tactical approaches and technical workarounds.
                    </p>
                  </div>

                  <Button
                    variant="filled"
                    onClick={() => onSubmitSolution(story.id)}
                    iconTrailing={<Icon name="arrow_forward" size={16} />}
                    data-testid="btn-submit-solution"
                  >
                    Submit your solution
                  </Button>
                </div>

                {/* Solutions List */}
                {solutions.length > 0 ? (
                  <div className="space-y-3">
                    {solutions.map((sol) => (
                      <div
                        key={sol.id}
                        className="rounded-[12px] p-4 border border-outline-variant/40 bg-surface hover:bg-surface-container transition-colors"
                        data-testid="solution-card"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold flex items-center justify-center uppercase">
                              {sol.display_name.slice(0, 2)}
                            </span>
                            <span className="m3-label-large font-bold text-on-surface">{sol.display_name}</span>
                          </div>
                          <span className="m3-label-small text-on-surface-variant">
                            {new Date(sol.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        <h5 className="m3-title-small font-bold text-on-surface mb-1">
                          {sol.title}
                        </h5>
                        <p className="m3-body-medium text-on-surface-variant line-clamp-2 leading-relaxed mb-3">
                          {sol.preview}
                        </p>

                        <button
                          onClick={() => setActiveSolutionModal(sol)}
                          className="m3-label-large font-bold text-primary hover:underline inline-flex items-center gap-1"
                          data-testid="btn-view-solution"
                        >
                          <span>View solution</span>
                          <Icon name="arrow_forward" size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center m3-body-small text-on-surface-variant rounded-[8px] border border-dashed border-outline-variant">
                    No solutions yet. Be the first to submit.
                  </div>
                )}
              </div>
            </section>
          </main>

          {/* ================= COLUMN 3: RIGHT ARTICLE IMAGE/MEDIA AREA ================= */}
          <aside className="hidden lg:block sticky top-32 z-10" aria-label="Article Media">
            <div className="rounded-[16px] bg-surface-container-low border border-outline-variant/40 p-4" data-testid="right-media-column">
              <div className="m3-label-small font-bold uppercase tracking-wider text-on-surface-variant mb-3 pb-1 border-b border-outline-variant/40">
                Media Documentation
              </div>

              {hasValidImage ? (
                <div className="space-y-2">
                  <div className="overflow-hidden rounded-[8px] border border-outline-variant/40 bg-surface-container-lowest aspect-[4/3] flex items-center justify-center">
                    <img
                      src={story.image_url!}
                      alt={story.title}
                      loading="lazy"
                      onError={() => setImageFailed(true)}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      data-testid="story-media-image"
                    />
                  </div>
                  <p className="m3-label-small text-on-surface-variant/70 italic leading-tight">
                    Source capture from original publication reference.
                  </p>
                </div>
              ) : (
                /* Blank Placeholder Rule: surface-container-lowest fill and outline-variant border, no icon */
                <div
                  className="aspect-[4/3] rounded-[8px] border border-dashed border-outline-variant bg-surface-container-lowest flex flex-col items-center justify-center p-4 text-center"
                  data-testid="story-blank-placeholder"
                >
                  <span className="m3-label-small uppercase font-bold tracking-widest text-on-surface-variant/60">
                    No Media Documented
                  </span>
                  <span className="m3-body-small text-on-surface-variant/40 mt-1">
                    Editorial text briefing only
                  </span>
                </div>
              )}

              {/* Opportunity Sidebar Snippet */}
              {story.opportunity && (
                <div className="mt-4 pt-3 border-t border-outline-variant/40 space-y-1.5">
                  <div className="flex items-center justify-between m3-label-small uppercase font-bold">
                    <span className="text-tertiary">Opportunity Signal</span>
                    <span className="text-on-surface-variant">{Math.round(story.opportunity.confidence * 100)}% Conf.</span>
                  </div>
                  <p className="m3-body-small text-on-surface font-medium leading-snug">
                    {story.opportunity.idea}
                  </p>
                </div>
              )}
            </div>
          </aside>

        </div>
      </div>

      {/* Solution Detail Dialog (M3 Dialog with 28dp radius and opaque surface) */}
      {activeSolutionModal && (
        <Dialog
          open={Boolean(activeSolutionModal)}
          onClose={() => setActiveSolutionModal(null)}
          title={activeSolutionModal.title}
          actions={
            <Button variant="filled" onClick={() => setActiveSolutionModal(null)}>
              Close
            </Button>
          }
        >
          <div className="space-y-4" data-testid="solution-modal">
            <div className="m3-body-small text-on-surface-variant flex items-center gap-2">
              <span className="font-semibold text-on-surface">Author: {activeSolutionModal.display_name}</span>
              <span>&bull;</span>
              <span>{new Date(activeSolutionModal.created_at).toLocaleDateString()}</span>
            </div>

            <div className="m3-body-medium text-on-surface whitespace-pre-wrap leading-relaxed rounded-[8px] bg-surface-container p-4 border border-outline-variant/30">
              {activeSolutionModal.body}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
};
