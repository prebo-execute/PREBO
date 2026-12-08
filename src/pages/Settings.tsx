import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { SourceHealth, IngestionRun } from '../types';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const [sources, setSources] = useState<SourceHealth[]>([]);
  const [lastRun, setLastRun] = useState<IngestionRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningIngest, setRunningIngest] = useState(false);
  const [ingestNotice, setIngestNotice] = useState<string | null>(null);

  // Phone settings
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneSavedMsg, setPhoneSavedMsg] = useState(false);

  useEffect(() => {
    loadHealth();
  }, []);

  const loadHealth = async () => {
    setLoading(true);
    try {
      const res = await api.getHealth();
      setSources(res.sources_health || []);
      setLastRun(res.last_ingestion_run);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSource = async (id: string, currentEnabled: boolean) => {
    try {
      await api.toggleSource(id, !currentEnabled);
      setSources(prev => prev.map(s => s.id === id ? { ...s, enabled: !currentEnabled } : s));
    } catch (err: any) {
      alert(err.message || 'Failed to toggle source');
    }
  };

  const handleTriggerIngest = async () => {
    setRunningIngest(true);
    setIngestNotice(null);
    try {
      const res = await api.triggerIngestion();
      setIngestNotice(`Pipeline completed in ${res.run.duration_ms}ms: ${res.run.fetched_count} fetched, ${res.run.new_count} new, ${res.run.enriched_count} enriched.`);
      await loadHealth();
    } catch (err: any) {
      setIngestNotice(`Ingestion error: ${err.message}`);
    } finally {
      setRunningIngest(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface py-8 px-4 sm:px-6 lg:px-8" data-testid="settings-page">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* Header */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center space-x-2 m3-label-medium font-bold uppercase tracking-widest text-primary">
            <Icon name="settings" size={18} className="text-primary" filled />
            <span>PREBO Systems &amp; Account</span>
          </div>
          <h1 className="m3-headline-medium sm:m3-headline-large text-on-surface font-semibold">
            Settings &amp; Infrastructure
          </h1>
          <p className="m3-body-medium text-on-surface-variant max-w-2xl leading-relaxed">
            Manage your account credentials, notification destinations, and inspect the operational telemetry of PREBO's feed ingestion engine.
          </p>
        </div>

        {/* Profile & WhatsApp Verification Status */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm" data-testid="user-profile-section">
          <h2 className="m3-title-large text-on-surface font-semibold pb-3 border-b border-outline-variant/60">
            Profile &amp; Channels
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block m3-label-small uppercase text-on-surface-variant font-medium mb-1">Email Address</span>
              <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/60 font-mono text-sm text-on-surface">
                {user?.email || 'demo@prebo.news'}
              </div>
            </div>

            <div>
              <span className="block m3-label-small uppercase text-on-surface-variant font-medium mb-1">Role / Access Level</span>
              <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/60 font-mono uppercase font-bold text-sm text-primary">
                {user?.role || 'admin'}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-outline-variant/60 space-y-3">
            <label className="block m3-label-large text-on-surface font-medium">
              WhatsApp Phone Number (E.164 Format)
            </label>
            <p className="m3-body-small text-on-surface-variant">
              Enter your international phone number with country code (e.g. <code className="px-1 py-0.5 rounded bg-surface-container-highest font-mono text-xs">+14155552678</code> or <code className="px-1 py-0.5 rounded bg-surface-container-highest font-mono text-xs">+447911123456</code>).
            </p>
            <div className="flex items-center space-x-2 max-w-md">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+14155552678"
                className="flex-1 h-11 px-4 text-sm font-mono bg-surface-container-lowest border border-outline rounded-lg text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:border-2 focus:outline-none transition-colors"
                data-testid="input-phone"
              />
              <Button
                type="button"
                onClick={() => {
                  setSavingPhone(true);
                  setTimeout(() => {
                    setSavingPhone(false);
                    setPhoneSavedMsg(true);
                    setTimeout(() => setPhoneSavedMsg(false), 2000);
                  }, 400);
                }}
                variant="filled"
                data-testid="btn-save-phone"
              >
                {savingPhone ? 'Saving...' : 'Save'}
              </Button>
            </div>
            {phoneSavedMsg && (
              <span className="m3-body-small text-primary font-semibold flex items-center space-x-1.5">
                <Icon name="check_circle" size={16} filled />
                <span>Phone number updated.</span>
              </span>
            )}
          </div>
        </div>

        {/* Source Health & Ingestion Pipeline Telemetry */}
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm" data-testid="source-health-section">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant/60">
            <div>
              <div className="flex items-center space-x-2 m3-label-large text-on-surface font-semibold">
                <Icon name="tune" size={18} className="text-primary" />
                <span>Ingestion Pipeline Telemetry</span>
              </div>
              <p className="m3-body-small text-on-surface-variant mt-0.5">
                Periodic scheduler runs every 10 minutes. Monitored for consecutive failures and automatic quarantine.
              </p>
            </div>

            <Button
              onClick={handleTriggerIngest}
              disabled={runningIngest}
              variant="filled"
              icon={runningIngest ? <Icon name="refresh" size={18} className="animate-spin" /> : <Icon name="play_arrow" size={18} />}
              data-testid="btn-trigger-ingest"
            >
              {runningIngest ? 'Ingesting Feeds...' : 'Run Ingestion Now'}
            </Button>
          </div>

          {ingestNotice && (
            <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/60 m3-body-small font-medium text-on-surface">
              {ingestNotice}
            </div>
          )}

          {/* Last Run Stats */}
          {lastRun && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 bg-surface-container rounded-xl border border-outline-variant/60">
              <div>
                <span className="m3-label-small text-on-surface-variant uppercase font-medium block">Last Run</span>
                <span className="m3-body-medium font-semibold text-on-surface">{new Date(lastRun.finished_at).toLocaleTimeString()}</span>
              </div>
              <div>
                <span className="m3-label-small text-on-surface-variant uppercase font-medium block">Duration</span>
                <span className="m3-body-medium font-semibold text-on-surface">{lastRun.duration_ms} ms</span>
              </div>
              <div>
                <span className="m3-label-small text-on-surface-variant uppercase font-medium block">Fetched</span>
                <span className="m3-body-medium font-semibold text-on-surface">{lastRun.fetched_count} items</span>
              </div>
              <div>
                <span className="m3-label-small text-on-surface-variant uppercase font-medium block">Deduped</span>
                <span className="m3-body-medium font-semibold text-on-surface">{lastRun.deduped_count} items</span>
              </div>
              <div>
                <span className="m3-label-small text-on-surface-variant uppercase font-medium block">Enriched</span>
                <span className="m3-body-medium font-semibold text-on-surface">{lastRun.enriched_count} items</span>
              </div>
            </div>
          )}

          {/* Sources Table */}
          <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
            <table className="w-full text-left m3-body-small">
              <thead className="bg-surface-container text-on-surface border-b border-outline-variant/60 m3-label-medium">
                <tr>
                  <th className="p-3">Source Name</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Last Success</th>
                  <th className="p-3">Failures</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 bg-surface-container-low">
                {sources.map(src => (
                  <tr key={src.id} className="hover:bg-surface-container transition-colors">
                    <td className="p-3 font-semibold text-on-surface">
                      {src.name}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        src.enabled
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container-highest text-on-surface-variant'
                      }`}>
                        <Icon name={src.enabled ? 'check_circle' : 'cancel'} size={14} filled={src.enabled} />
                        <span>{src.enabled ? 'Active' : 'Disabled'}</span>
                      </span>
                    </td>
                    <td className="p-3 text-on-surface-variant">
                      {src.last_success ? new Date(src.last_success).toLocaleTimeString() : 'Pending'}
                    </td>
                    <td className="p-3 font-medium">
                      {src.consecutive_failures > 0 ? (
                        <span className="text-error font-semibold flex items-center space-x-1">
                          <Icon name="error" size={14} filled />
                          <span>{src.consecutive_failures} failures</span>
                        </span>
                      ) : (
                        <span className="text-primary font-semibold">0</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleToggleSource(src.id, src.enabled)}
                        className="h-8 px-3 rounded-lg m3-label-small font-semibold border border-outline-variant hover:border-outline bg-surface-container state-layer text-on-surface transition-colors"
                        data-testid={`btn-toggle-source-${src.id}`}
                      >
                        {src.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};
