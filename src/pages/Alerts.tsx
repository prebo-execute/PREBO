import React, { useState, useEffect } from 'react';
import { AlertRule, AlertLogItem } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';
import { Slider } from '../components/ui/Slider';
import { Switch } from '../components/ui/Switch';
import { ImportanceBadge, StatusBadge } from '../components/ui/Badge';

interface AlertsProps {
  onOpenWhatsAppHub?: () => void;
}

export const Alerts: React.FC<AlertsProps> = ({ onOpenWhatsAppHub }) => {
  const { user } = useAuth();
  const [rule, setRule] = useState<AlertRule | null>(null);
  const [channelsConfigured, setChannelsConfigured] = useState({
    email_configured: false,
    whatsapp_configured: false
  });
  const [history, setHistory] = useState<AlertLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // New keyword input
  const [keywordInput, setKeywordInput] = useState('');

  // Test dispatch status
  const [testStatus, setTestStatus] = useState<{ channel: string; message: string } | null>(null);
  const [testingChannel, setTestingChannel] = useState<string | null>(null);

  useEffect(() => {
    loadAlertData();
  }, [user]);

  const loadAlertData = async () => {
    setLoading(true);
    try {
      const [rulesRes, historyRes] = await Promise.all([
        api.getAlertRules(),
        api.getAlertHistory()
      ]);
      setRule(rulesRes.rule);
      setChannelsConfigured(rulesRes.channels);
      setHistory(historyRes.history);
    } catch {
      // defaults handled
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rule) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await api.updateAlertRules(rule);
      setRule(res.rule);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      alert(err.message || 'Failed to update alert rules');
    } finally {
      setSaving(false);
    }
  };

  const handleAddKeyword = () => {
    if (!keywordInput.trim() || !rule) return;
    if (!rule.keywords.includes(keywordInput.trim())) {
      setRule({ ...rule, keywords: [...rule.keywords, keywordInput.trim()] });
    }
    setKeywordInput('');
  };

  const handleRemoveKeyword = (kw: string) => {
    if (!rule) return;
    setRule({ ...rule, keywords: rule.keywords.filter(k => k !== kw) });
  };

  const handleCategoryToggle = (cat: string) => {
    if (!rule) return;
    const cats = rule.categories.includes(cat)
      ? rule.categories.filter(c => c !== cat)
      : [...rule.categories, cat];
    setRule({ ...rule, categories: cats });
  };

  const handleSendTest = async (channel: 'email' | 'whatsapp') => {
    setTestingChannel(channel);
    setTestStatus(null);
    try {
      const res = await api.sendTestAlert(channel);
      setTestStatus({ channel, message: res.message });
      // Reload history to reflect test log
      api.getAlertHistory().then(h => setHistory(h.history));
    } catch (err: any) {
      setTestStatus({ channel, message: err.message || 'Test send failed' });
    } finally {
      setTestingChannel(null);
    }
  };

  if (loading || !rule) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 animate-pulse space-y-6">
        <div className="h-8 w-48 bg-surface-container-highest rounded"></div>
        <div className="h-64 bg-surface-container-low border border-outline-variant/60 rounded-2xl"></div>
      </div>
    );
  }

  const allCategories = ['world', 'markets', 'business', 'ai', 'startups'];

  return (
    <div className="min-h-screen bg-surface text-on-surface py-8 px-4 sm:px-6 lg:px-8" data-testid="alerts-page">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* Header */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center space-x-2 m3-label-medium font-bold uppercase tracking-widest text-primary">
            <Icon name="notifications" size={18} className="text-primary" filled />
            <span>Alert Engine Configuration</span>
          </div>
          <h1 className="m3-headline-medium sm:m3-headline-large text-on-surface font-semibold">
            Push Notifications &amp; Alert Rules
          </h1>
          <p className="m3-body-medium text-on-surface-variant max-w-2xl leading-relaxed">
            PREBO monitors incoming stories across your subscribed categories and pushes high-importance alerts via Email and WhatsApp.
          </p>

          {/* Provider Warning Banners if missing keys */}
          <div className="space-y-3 pt-2">
            {!channelsConfigured.email_configured && (
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/60 text-on-surface-variant flex items-start space-x-3">
                <Icon name="warning" size={20} className="text-tertiary flex-shrink-0 mt-0.5" filled />
                <div className="m3-body-small">
                  <strong className="text-on-surface font-semibold">Email Delivery In Simulation Mode: </strong>
                  <code className="px-1.5 py-0.5 rounded bg-surface-container-highest font-mono text-xs">RESEND_API_KEY</code> is not configured on the server. Outbound email dispatches will be simulated and logged in the alert ledger without external network errors.
                </div>
              </div>
            )}
            {!channelsConfigured.whatsapp_configured && (
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/60 text-on-surface-variant flex items-start space-x-3">
                <Icon name="warning" size={20} className="text-tertiary flex-shrink-0 mt-0.5" filled />
                <div className="m3-body-small">
                  <strong className="text-on-surface font-semibold">WhatsApp Delivery In Sandbox Mode: </strong>
                  <code className="px-1.5 py-0.5 rounded bg-surface-container-highest font-mono text-xs">TWILIO_ACCOUNT_SID</code> is not configured. Outbound WhatsApp alerts will be gracefully queued and recorded in the alert ledger.
                </div>
              </div>
            )}
          </div>

          {onOpenWhatsAppHub && (
            <div className="pt-3 border-t border-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="m3-body-small text-on-surface-variant">
                <strong className="text-on-surface font-semibold">WhatsApp AI Problem Concierge: </strong>
                Test the 4-question conversational matcher and connect Twilio or Meta WhatsApp webhooks.
              </div>
              <Button
                type="button"
                variant="tonal"
                icon={<Icon name="chat" size={16} />}
                onClick={onOpenWhatsAppHub}
                data-testid="btn-open-whatsapp-hub"
              >
                Open WhatsApp AI Hub
              </Button>
            </div>
          )}
        </div>

        {/* Alert Rule Form */}
        <form onSubmit={handleSaveRule} className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm" data-testid="alert-rules-form">
          <h2 className="m3-title-large text-on-surface font-semibold pb-4 border-b border-outline-variant/60">
            Delivery Criteria &amp; Thresholds
          </h2>

          {/* 1. Minimum Importance Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="m3-label-large text-on-surface font-medium flex items-center space-x-2">
                <span>Minimum Importance Score Threshold:</span>
                <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-bold text-xs">{rule.min_importance}/10</span>
              </label>
              <span className="m3-body-small text-on-surface-variant">
                {rule.min_importance >= 9 ? 'Critical / Breaking only' : rule.min_importance >= 7 ? 'High Impact & Sector Pivots' : 'Moderate & Notable'}
              </span>
            </div>
            <Slider
              min={1}
              max={10}
              step={1}
              value={rule.min_importance}
              onChange={(val) => setRule({ ...rule, min_importance: val })}
              data-testid="alert-importance-slider"
            />
            <div className="flex justify-between m3-label-small text-on-surface-variant/70 px-1">
              <span>1 (All Noise)</span>
              <span>5 (Standard News)</span>
              <span>8 (Default: Sector Impact)</span>
              <span>10 (Market Moving)</span>
            </div>
          </div>

          {/* 2. Subscribed Categories */}
          <div className="space-y-3 pt-3 border-t border-outline-variant/60">
            <label className="block m3-label-large text-on-surface font-medium">
              Subscribed Topic Categories
            </label>
            <div className="flex flex-wrap gap-2">
              {allCategories.map(cat => {
                const checked = rule.categories.includes(cat);
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => handleCategoryToggle(cat)}
                    className={`h-9 px-4 rounded-lg m3-label-medium capitalize transition-all state-layer flex items-center space-x-1.5 ${
                      checked
                        ? 'bg-secondary-container text-on-secondary-container font-semibold shadow-xs'
                        : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface'
                    }`}
                    data-testid={`category-toggle-${cat}`}
                  >
                    {checked && <Icon name="check" size={16} className="text-on-secondary-container" />}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Watchlist / Keyword Filters */}
          <div className="space-y-3 pt-3 border-t border-outline-variant/60">
            <label className="block m3-label-large text-on-surface font-medium">
              Watchlist Keywords (Optional Filter)
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                placeholder="e.g. NVIDIA, Federal Reserve, Series A, Antitrust..."
                className="flex-1 h-11 px-4 text-sm bg-surface-container-lowest border border-outline rounded-lg text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:border-2 focus:outline-none transition-colors"
                data-testid="input-alert-keyword"
              />
              <Button
                type="button"
                onClick={handleAddKeyword}
                variant="tonal"
                data-testid="btn-add-keyword"
              >
                Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {rule.keywords.map(kw => (
                <span
                  key={kw}
                  className="inline-flex items-center space-x-1.5 h-8 px-3 rounded-lg bg-surface-container-high border border-outline-variant text-on-surface m3-label-medium"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(kw)}
                    className="hover:text-error transition-colors ml-0.5 rounded-full p-0.5"
                    aria-label={`Remove keyword ${kw}`}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </span>
              ))}
              {rule.keywords.length === 0 && (
                <span className="m3-body-small text-on-surface-variant italic">
                  No keywords restricted. Alerts will trigger across all topics matching your score threshold.
                </span>
              )}
            </div>
          </div>

          {/* 4. Quiet Hours & Timezone */}
          <div className="space-y-4 pt-3 border-t border-outline-variant/60">
            <div className="flex items-center justify-between">
              <div>
                <label className="m3-label-large text-on-surface font-medium">
                  Quiet Hours Protection
                </label>
                <p className="m3-body-small text-on-surface-variant">
                  Suppress instant alerts during off-hours according to your timezone.
                </p>
              </div>
              <Switch
                checked={rule.quiet_hours_enabled}
                onChange={(checked) => setRule({ ...rule, quiet_hours_enabled: checked })}
                data-testid="checkbox-quiet-hours"
              />
            </div>

            {rule.quiet_hours_enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-surface-container border border-outline-variant/60">
                <div>
                  <label className="block m3-label-small text-on-surface-variant mb-1 font-medium">Start Time</label>
                  <input
                    type="time"
                    value={rule.quiet_hours_start}
                    onChange={(e) => setRule({ ...rule, quiet_hours_start: e.target.value })}
                    className="w-full h-10 px-3 text-xs bg-surface-container-lowest border border-outline rounded-lg text-on-surface"
                  />
                </div>
                <div>
                  <label className="block m3-label-small text-on-surface-variant mb-1 font-medium">End Time</label>
                  <input
                    type="time"
                    value={rule.quiet_hours_end}
                    onChange={(e) => setRule({ ...rule, quiet_hours_end: e.target.value })}
                    className="w-full h-10 px-3 text-xs bg-surface-container-lowest border border-outline rounded-lg text-on-surface"
                  />
                </div>
                <div>
                  <label className="block m3-label-small text-on-surface-variant mb-1 font-medium">Timezone</label>
                  <select
                    value={rule.timezone}
                    onChange={(e) => setRule({ ...rule, timezone: e.target.value })}
                    className="w-full h-10 px-3 text-xs bg-surface-container-lowest border border-outline rounded-lg text-on-surface"
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                    <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* 5. Channel Toggles & Rate Limits */}
          <div className="space-y-4 pt-3 border-t border-outline-variant/60">
            <label className="block m3-label-large text-on-surface font-medium">
              Active Channels &amp; Delivery Pace
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-outline-variant/60 bg-surface-container flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                    <Icon name="mail" size={20} />
                  </div>
                  <div>
                    <div className="m3-label-large text-on-surface font-semibold">Email Alerts</div>
                    <div className="m3-body-small text-on-surface-variant">{user?.email || 'Account email'}</div>
                  </div>
                </div>
                <Switch
                  checked={rule.email_enabled}
                  onChange={(checked) => setRule({ ...rule, email_enabled: checked })}
                  data-testid="toggle-email-alerts"
                />
              </div>

              <div className="p-4 rounded-xl border border-outline-variant/60 bg-surface-container flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                    <Icon name="chat" size={20} />
                  </div>
                  <div>
                    <div className="m3-label-large text-on-surface font-semibold">WhatsApp Alerts</div>
                    <div className="m3-body-small text-on-surface-variant">{user?.phone || 'Configure in settings'}</div>
                  </div>
                </div>
                <Switch
                  checked={rule.whatsapp_enabled}
                  onChange={(checked) => setRule({ ...rule, whatsapp_enabled: checked })}
                  data-testid="toggle-whatsapp-alerts"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block m3-label-small text-on-surface-variant mb-1 font-medium">
                  Max Alerts Per Hour (Rate Limiting)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={rule.max_alerts_per_hour}
                  onChange={(e) => setRule({ ...rule, max_alerts_per_hour: Number(e.target.value) })}
                  className="w-full h-11 px-3 text-xs bg-surface-container-lowest border border-outline rounded-lg text-on-surface"
                />
              </div>

              <div>
                <label className="block m3-label-small text-on-surface-variant mb-1 font-medium">
                  Delivery Mode
                </label>
                <select
                  value={rule.digest_mode}
                  onChange={(e) => setRule({ ...rule, digest_mode: e.target.value as any })}
                  className="w-full h-11 px-3 text-xs bg-surface-container-lowest border border-outline rounded-lg text-on-surface"
                >
                  <option value="instant">Instant Dispatch (When Story Breaks)</option>
                  <option value="hourly">Hourly Digest</option>
                  <option value="daily">Daily 8:00 AM Digest</option>
                </select>
              </div>
            </div>
          </div>

          {/* Save Rule Button */}
          <div className="flex items-center justify-between pt-5 border-t border-outline-variant/60">
            {saveSuccess ? (
              <span className="inline-flex items-center space-x-2 m3-body-small text-primary font-semibold">
                <Icon name="check_circle" size={18} className="text-primary" filled />
                <span>Alert rules saved successfully.</span>
              </span>
            ) : (
              <span className="m3-body-small text-on-surface-variant">
                Changes take effect on subsequent ingestion batches.
              </span>
            )}

            <Button
              type="submit"
              disabled={saving}
              variant="filled"
              data-testid="btn-save-alert-rules"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </Button>
          </div>
        </form>

        {/* Test Dispatch Panel */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-4 shadow-sm" data-testid="test-dispatch-panel">
          <div className="pb-3 border-b border-outline-variant/60">
            <h3 className="m3-title-large text-on-surface font-semibold">
              Dispatch Channel Verification
            </h3>
            <p className="m3-body-medium text-on-surface-variant mt-1">
              Send an immediate test alert to verify delivery pipeline configuration.
            </p>
          </div>

          {testStatus && (
            <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/60 space-y-1">
              <div className="m3-label-medium uppercase tracking-wider text-primary font-semibold">
                Verification Result ({testStatus.channel})
              </div>
              <p className="m3-body-small text-on-surface">{testStatus.message}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => handleSendTest('email')}
              disabled={testingChannel !== null}
              variant="outlined"
              icon={<Icon name="mail" size={18} />}
              data-testid="btn-test-email"
            >
              {testingChannel === 'email' ? 'Dispatching...' : 'Send Test Email'}
            </Button>

            <Button
              type="button"
              onClick={() => handleSendTest('whatsapp')}
              disabled={testingChannel !== null}
              variant="outlined"
              icon={<Icon name="chat" size={18} />}
              data-testid="btn-test-whatsapp"
            >
              {testingChannel === 'whatsapp' ? 'Dispatching...' : 'Send Test WhatsApp'}
            </Button>
          </div>
        </div>

        {/* Alert History Table */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-4 shadow-sm" data-testid="alert-history-table">
          <h3 className="m3-title-large text-on-surface font-semibold pb-3 border-b border-outline-variant/60">
            Alert Delivery Ledger (Idempotent History)
          </h3>

          <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
            <table className="w-full text-left m3-body-small">
              <thead className="bg-surface-container text-on-surface border-b border-outline-variant/60 m3-label-medium">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Story Headline</th>
                  <th className="p-3">Channel</th>
                  <th className="p-3">Score</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 bg-surface-container-low">
                {history.length > 0 ? (
                  history.map(item => (
                    <tr key={item.id} className="hover:bg-surface-container transition-colors">
                      <td className="p-3 text-on-surface-variant whitespace-nowrap">
                        {new Date(item.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} &bull; {new Date(item.sent_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 font-medium text-on-surface max-w-xs truncate">
                        {item.headline}
                      </td>
                      <td className="p-3 uppercase font-semibold m3-label-small text-on-surface-variant">
                        {item.channel}
                      </td>
                      <td className="p-3">
                        <ImportanceBadge score={item.importance} />
                      </td>
                      <td className="p-3">
                        <StatusBadge status={item.status as any} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-on-surface-variant">
                      No alert dispatches recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};
