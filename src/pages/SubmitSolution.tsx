import React, { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';

interface SubmitSolutionProps {
  storyId: string;
  onReturnToStory: () => void;
}

export const SubmitSolution: React.FC<SubmitSolutionProps> = ({ storyId, onReturnToStory }) => {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [preview, setPreview] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('You must be signed in to submit a solution.');
      return;
    }

    if (!title.trim() || title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }

    if (!body.trim() || body.trim().length < 20) {
      setError('Solution body must be at least 20 characters with actionable technical detail.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await api.postSolution(storyId, {
        title: title.trim(),
        preview: preview.trim() || body.trim().slice(0, 160) + '...',
        body: body.trim()
      });
      setSuccess(true);
      setTimeout(() => {
        onReturnToStory();
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to submit solution');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface py-10 px-4 sm:px-6 lg:px-8" data-testid="submit-solution-page">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={onReturnToStory}
          className="inline-flex items-center space-x-2 m3-label-large text-on-surface-variant hover:text-on-surface mb-6 state-layer rounded-full px-3 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          data-testid="btn-back-to-story"
        >
          <Icon name="arrow_back" size={18} />
          <span>Return to story</span>
        </button>

        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="border-b border-outline-variant/60 pb-5">
            <span className="m3-label-medium font-bold uppercase tracking-wider text-primary">
              Community Engineering
            </span>
            <h1 className="m3-headline-medium text-on-surface mt-1.5">
              Submit Your Solution
            </h1>
            <p className="m3-body-medium text-on-surface-variant mt-1.5">
              Contribute a tactical fix, configuration parameter, or architectural approach for this story.
            </p>
          </div>

          {success ? (
            <div className="p-8 bg-primary-container text-on-primary-container rounded-xl text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center mx-auto">
                <Icon name="check_circle" size={28} filled />
              </div>
              <h3 className="m3-title-large text-on-primary-container font-semibold">Solution Submitted</h3>
              <p className="m3-body-medium text-on-primary-container/80">Returning to story briefing...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-4 rounded-xl bg-error-container text-on-error-container border border-error/20 flex items-start space-x-3">
                  <Icon name="error" size={20} className="text-error flex-shrink-0 mt-0.5" filled />
                  <div className="m3-body-small font-medium">{error}</div>
                </div>
              )}

              <TextField
                label="Approach Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Kernel Bypass & Epoll Optimization"
                data-testid="input-solution-title"
                required
              />

              <TextField
                label="Concise Preview / Summary (Optional)"
                value={preview}
                onChange={(e) => setPreview(e.target.value)}
                placeholder="One sentence describing the mechanical takeaway..."
                data-testid="input-solution-preview"
              />

              <div>
                <label className="block m3-label-medium text-on-surface mb-2 font-medium">
                  Technical Details &amp; Walkthrough
                </label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={8}
                  placeholder="Provide concrete implementation steps, configuration diffs, or benchmark telemetry (plain text only)..."
                  className="w-full p-4 m3-body-medium bg-surface-container-lowest border border-outline rounded-lg text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:border-2 focus:outline-none transition-colors resize-y"
                  data-testid="input-solution-body"
                  required
                />
              </div>

              <div className="pt-3 border-t border-outline-variant/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <span className="m3-body-small text-on-surface-variant">
                  Submitting as: <strong className="text-on-surface font-semibold">{user?.display_name || 'Guest (Sign in required)'}</strong>
                </span>

                <Button
                  type="submit"
                  disabled={submitting || !user}
                  variant="filled"
                  icon={submitting ? undefined : <Icon name="send" size={18} />}
                  data-testid="btn-submit-solution-form"
                >
                  {submitting ? 'Publishing...' : 'Publish Solution'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
