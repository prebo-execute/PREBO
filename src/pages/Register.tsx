import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button, TextField, Icon } from '../components/ui';

interface RegisterProps {
  onSuccess: () => void;
  onNavigateLogin: () => void;
}

/**
 * Material Design 3 Register Page
 * Structure: Centered 400dp-max container in filled surface-container-low
 * Controls: Outlined fields, filled primary action, text button for alternate route
 */
export const Register: React.FC<RegisterProps> = ({ onSuccess, onNavigateLogin }) => {
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await register(email, password, displayName, phone || undefined);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-surface flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8"
      data-testid="register-page"
    >
      <div className="w-full max-w-[400px] rounded-[12px] bg-surface-container-low p-6 sm:p-8 flex flex-col gap-6 border border-outline-variant/30">
        <div className="text-center flex flex-col gap-1.5 pb-4 border-b border-outline-variant/40">
          <span className="font-sans text-3xl font-black tracking-tight text-on-surface uppercase">
            PREBO
          </span>
          <h1 className="m3-title-large text-on-surface font-semibold">
            Create your account
          </h1>
          <p className="m3-body-small text-on-surface-variant">
            Set up real-time news scoring, opportunity radar, and push notifications.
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
            label="Display Name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Alex Mercer"
            required
            autoComplete="name"
            data-testid="input-register-name"
          />

          <TextField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            required
            autoComplete="email"
            data-testid="input-register-email"
          />

          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            supportingText="Must contain at least 8 characters"
            required
            autoComplete="new-password"
            data-testid="input-register-password"
          />

          <TextField
            label="WhatsApp Phone Number (Optional)"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+14155552678"
            supportingText="E.164 formatted for WhatsApp notifications"
            autoComplete="tel"
            data-testid="input-register-phone"
          />

          <Button
            type="submit"
            variant="filled"
            disabled={loading}
            iconTrailing={<Icon name="arrow_forward" size={18} />}
            className="w-full mt-2"
            data-testid="btn-register-submit"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </Button>
        </form>

        <div className="text-center pt-2 border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-center gap-1.5 m3-body-small text-on-surface-variant">
          <span>Already have an account?</span>
          <button
            onClick={onNavigateLogin}
            className="m3-label-large font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded px-1"
            data-testid="link-login"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
};
