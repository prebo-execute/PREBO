import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button, TextField, Icon } from '../components/ui';

interface LoginProps {
  onSuccess: () => void;
  onNavigateRegister: () => void;
}

/**
 * Material Design 3 Login Page
 * Structure: Centered 400dp-max container in filled surface-container-low
 * Controls: Outlined fields, filled primary action, text button for alternate route
 */
export const Login: React.FC<LoginProps> = ({ onSuccess, onNavigateRegister }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('demo@prebo.news');
  const [password, setPassword] = useState('PreboPass2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-surface flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8"
      data-testid="login-page"
    >
      <div className="w-full max-w-[400px] rounded-[12px] bg-surface-container-low p-6 sm:p-8 flex flex-col gap-6 border border-outline-variant/30">
        <div className="text-center flex flex-col gap-1.5 pb-4 border-b border-outline-variant/40">
          <span className="font-sans text-3xl font-black tracking-tight text-on-surface uppercase">
            PREBO
          </span>
          <h1 className="m3-title-large text-on-surface font-semibold">
            Sign in to your briefing
          </h1>
          <p className="m3-body-small text-on-surface-variant">
            Enter credentials to access personalized alerts and radar briefings.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-[8px] bg-error-container text-on-error-container m3-body-small flex items-center gap-2 border border-error/20"
          >
            <Icon name="error" size={18} filled className="text-error flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            data-testid="input-login-email"
          />

          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            data-testid="input-login-password"
          />

          <Button
            type="submit"
            variant="filled"
            disabled={loading}
            iconTrailing={<Icon name="arrow_forward" size={18} />}
            className="w-full mt-2"
            data-testid="btn-login-submit"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </Button>
        </form>

        {/* Demo credentials hint */}
        <div className="p-3.5 rounded-[8px] bg-surface-container-high border border-outline-variant/40 m3-body-small text-on-surface-variant flex flex-col gap-1">
          <span className="m3-label-small uppercase tracking-wider text-primary font-bold">
            Seeded Demo Account:
          </span>
          <div>
            Email: <code className="text-on-surface font-mono font-medium">demo@prebo.news</code>
          </div>
          <div>
            Password: <code className="text-on-surface font-mono font-medium">PreboPass2026!</code>
          </div>
        </div>

        <div className="text-center pt-2 border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-center gap-1.5 m3-body-small text-on-surface-variant">
          <span>Don't have an account yet?</span>
          <button
            onClick={onNavigateRegister}
            className="m3-label-large font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded px-1"
            data-testid="link-register"
          >
            Create an account
          </button>
        </div>
      </div>
    </div>
  );
};
