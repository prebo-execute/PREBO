import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  WhatsAppMatchedProblem,
  WhatsAppSession,
  WhatsAppStatus,
  WhatsAppStep,
} from '../types';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';

interface WhatsAppHubProps {
  onOpenStory: (storyId: string) => void;
}

const STEP_META: Array<{ key: WhatsAppStep; label: string; short: string }> = [
  { key: 'ask_problems', label: 'Problems to Solve', short: '1. Problems' },
  { key: 'ask_sectors', label: 'Sectors & Domains', short: '2. Sectors' },
  { key: 'ask_skills', label: 'Skills & Expertise', short: '3. Skills' },
  { key: 'ask_passions', label: 'Passions & Focus', short: '4. Passions' },
  { key: 'completed', label: 'Top 5 Matched', short: 'Top 5 Match' },
];

const QUICK_SUGGESTIONS: Record<WhatsAppStep, string[]> = {
  welcome: ['Hi, match me with relevant problems on PREBO'],
  ask_problems: [
    'Reducing B2B payment settlement delays and credit friction for Indian SMBs',
    'Cutting enterprise LLM inference latency and GPU orchestration costs',
    'Fixing fragmented supply chain visibility and climate compliance',
  ],
  ask_sectors: [
    'Indian FinTech, UPI infrastructure, and early-stage B2B SaaS',
    'AI Infrastructure, Developer Tools, and Semiconductors',
    'Climate Tech, Energy Storage, and Industrial Logistics',
  ],
  ask_skills: [
    'Full-stack TypeScript, distributed systems, and product strategy',
    'Machine learning, LLM evaluation, and cloud architecture',
    'Angel investing, financial modeling, and enterprise GTM',
  ],
  ask_passions: [
    'Founding a high-precision seed startup for Indian operators',
    'Building open-source developer tools and AI agent workflows',
    'Backing category-defining deep-tech and fintech founders',
  ],
  completed: ['1', '2', 'restart'],
};

interface PersonaPreset {
  id: string;
  label: string;
  name: string;
  answers: [string, string, string, string];
}

const PERSONA_PRESETS: PersonaPreset[] = [
  {
    id: 'fintech-founder',
    label: 'FinTech Founder',
    name: 'Aarav',
    answers: [
      'Solving B2B payment reconciliation, instant credit underwriting, and compliance friction for SMEs',
      'Indian Startups, FinTech, Capital Markets, and Enterprise SaaS',
      'Product strategy, payments architecture, growth, and venture fundraising',
      'Building capital-efficient financial infrastructure for Indian founders and operators',
    ],
  },
  {
    id: 'ai-builder',
    label: 'AI Systems Builder',
    name: 'Meera',
    answers: [
      'Lowering enterprise AI inference cost, hallucination risk, and multi-agent reliability challenges',
      'Artificial Intelligence, Semiconductors, Cloud Infrastructure, and Developer Tools',
      'Machine learning engineering, Python, distributed systems, and LLM evaluation',
      'Launching developer-first AI automation products with measurable ROI',
    ],
  },
  {
    id: 'macro-investor',
    label: 'Angel Investor',
    name: 'Rohan',
    answers: [
      'Spotting early market gaps, regulatory shifts, and high-conviction seed opportunities before consensus',
      'Startups, Capital Markets, Enterprise AI, and Global Macro Policy',
      'Venture due diligence, market sizing, operator networks, and business strategy',
      'Partnering with technical founders solving urgent enterprise bottlenecks',
    ],
  },
];

function getStepIndex(step: WhatsAppStep | undefined): number {
  if (!step || step === 'welcome') return -1;
  return STEP_META.findIndex((s) => s.key === step);
}

/**
 * Safely renders WhatsApp-formatted text (*bold*, _italic_, and direct /stories/:id links)
 * using pure React nodes (zero raw HTML injection).
 */
function renderWhatsAppFormattedBody(
  body: string,
  onOpenStory: (storyId: string) => void
) {
  const lines = body.split('\n');
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    const storyUrlMatch = trimmed.match(/(https?:\/\/[^\s]+\/stories\/([^\s/]+))/);

    if (storyUrlMatch) {
      const fullUrl = storyUrlMatch[1];
      const storyId = decodeURIComponent(storyUrlMatch[2]);
      const prefix = line.slice(0, line.indexOf(fullUrl));
      return (
        <div key={lineIdx} className="leading-relaxed break-words">
          <span>{prefix}</span>
          <button
            type="button"
            onClick={() => onOpenStory(storyId)}
            className="underline font-medium text-primary hover:opacity-80 cursor-pointer text-left break-all"
          >
            {fullUrl}
          </button>
        </div>
      );
    }

    // Parse *bold* and _italic_ segments safely
    const tokens = line.split(/(\*[^*]+\*|_[^_]+_)/g);
    return (
      <div key={lineIdx} className={trimmed === '' ? 'h-2' : 'leading-relaxed break-words'}>
        {tokens.map((tok, tokIdx) => {
          if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
            return (
              <strong key={tokIdx} className="font-semibold text-on-surface">
                {tok.slice(1, -1)}
              </strong>
            );
          }
          if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
            return (
              <em key={tokIdx} className="italic opacity-90">
                {tok.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={tokIdx}>{tok}</React.Fragment>;
        })}
      </div>
    );
  });
}

export const WhatsAppHub: React.FC<WhatsAppHubProps> = ({ onOpenStory }) => {
  const { user } = useAuth();
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [sessions, setSessions] = useState<WhatsAppSession[]>([]);
  const [activeSession, setActiveSession] = useState<WhatsAppSession | null>(null);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [runningPreset, setRunningPreset] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [activeSession?.messages.length, sending]);

  const loadInitialData = async () => {
    try {
      const [statusRes, sessionsRes] = await Promise.all([
        api.getWhatsAppStatus(),
        api.getWhatsAppSessions(),
      ]);
      setStatus(statusRes);
      setSessions(sessionsRes.sessions || []);

      if (sessionsRes.sessions && sessionsRes.sessions.length > 0) {
        setActiveSession(sessionsRes.sessions[0]);
      } else {
        // Start a clean welcome conversation automatically so the user sees Question 1 immediately
        await startNewSession();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect to WhatsApp AI engine.');
    }
  };

  const refreshSessionsAndStatus = async () => {
    try {
      const [statusRes, sessionsRes] = await Promise.all([
        api.getWhatsAppStatus(),
        api.getWhatsAppSessions(),
      ]);
      setStatus(statusRes);
      setSessions(sessionsRes.sessions || []);
    } catch {
      // ignore background refresh error
    }
  };

  const startNewSession = async (customName?: string) => {
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await api.sendWhatsAppSimMessage({
        displayName: customName || user?.display_name || 'Founder',
        message: 'Hi',
      });
      setActiveSession(res.session);
      await refreshSessionsAndStatus();
      return res.session;
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to initiate WhatsApp session.');
      return null;
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? inputText).trim();
    if (!content || sending || runningPreset) return;

    setInputText('');
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await api.sendWhatsAppSimMessage({
        sessionId: activeSession?.id,
        displayName: activeSession?.displayName || user?.display_name || 'Founder',
        message: content,
      });
      setActiveSession(res.session);
      await refreshSessionsAndStatus();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleRunPersonaDemo = async (preset: PersonaPreset) => {
    if (sending || runningPreset) return;
    setRunningPreset(preset.id);
    setErrorMsg(null);
    try {
      const initRes = await api.sendWhatsAppSimMessage({
        displayName: preset.name,
        message: 'Hi',
      });
      let currentSession = initRes.session;
      setActiveSession(currentSession);

      for (const answer of preset.answers) {
        const turnRes = await api.sendWhatsAppSimMessage({
          sessionId: currentSession.id,
          displayName: preset.name,
          message: answer,
        });
        currentSession = turnRes.session;
        setActiveSession(currentSession);
      }
      await refreshSessionsAndStatus();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Demo conversation interrupted.');
    } finally {
      setRunningPreset(null);
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await api.deleteWhatsAppSession(id);
      const remaining = sessions.filter((s) => s.id !== id);
      setSessions(remaining);
      if (activeSession?.id === id) {
        setActiveSession(remaining[0] || null);
      }
      refreshSessionsAndStatus();
    } catch {
      // ignore
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const currentStep: WhatsAppStep = activeSession?.step || 'welcome';
  const currentStepIdx = getStepIndex(currentStep);
  const suggestions = QUICK_SUGGESTIONS[currentStep] || [];
  const matchedProblems: WhatsAppMatchedProblem[] = activeSession?.matchedProblems || [];

  return (
    <main
      className="min-h-screen bg-surface text-on-surface py-8 px-4 sm:px-6 lg:px-8"
      data-testid="whatsapp-hub-page"
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Page Header */}
        <section className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-primary">
                <Icon name="chat" size={16} className="text-primary" />
                <span>WhatsApp AI Automation</span>
              </div>
              <h1 className="m3-headline-medium sm:m3-headline-large text-on-surface font-semibold tracking-tight">
                Personalised Problem Discovery over WhatsApp
              </h1>
              <p className="m3-body-medium text-on-surface-variant leading-relaxed">
                An AI-powered WhatsApp concierge that interviews users across 4 focused dimensions—problems, sectors, skills, and passions—then delivers their <strong className="text-on-surface font-semibold">Top 5 most relevant PREBO problems</strong> with direct links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="tonal"
                icon={<Icon name="refresh" size={16} />}
                onClick={() => startNewSession()}
                disabled={sending || runningPreset !== null}
                data-testid="whatsapp-new-chat-btn"
              >
                New Discovery Chat
              </Button>
            </div>
          </div>

          {/* 4-Step Workflow Progress Bar */}
          <div className="mt-6 pt-5 border-t border-outline-variant/50 grid grid-cols-2 sm:grid-cols-5 gap-2">
            {STEP_META.map((step, idx) => {
              const isDone = currentStep === 'completed' ? true : idx < currentStepIdx;
              const isCurrent = currentStep !== 'completed' && idx === currentStepIdx;
              return (
                <div
                  key={step.key}
                  className={`px-3 py-2 rounded-lg border text-xs font-mono transition-colors flex items-center gap-2 ${
                    isCurrent
                      ? 'bg-primary-container text-on-primary-container border-primary/50 font-bold'
                      : isDone
                      ? 'bg-surface-container text-on-surface border-outline-variant/70'
                      : 'bg-surface text-on-surface-variant border-outline-variant/40'
                  }`}
                >
                  <Icon
                    name={isDone ? 'check_circle' : 'radio_button_unchecked'}
                    size={15}
                    filled={isDone}
                    className={isDone || isCurrent ? 'text-primary' : 'text-on-surface-variant/60'}
                  />
                  <span className="truncate">{step.short}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Main 12-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Live Interactive WhatsApp Business Chat */}
          <section className="lg:col-span-7 min-w-0 flex flex-col bg-surface-container-low border border-outline-variant/60 rounded-2xl overflow-hidden shadow-xs">
            {/* WhatsApp Business Header */}
            <div className="px-5 py-3.5 bg-surface-container border-b border-outline-variant/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold font-mono text-sm">
                  P
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="m3-title-small font-semibold text-on-surface">
                      PREBO Intelligence Concierge
                    </span>
                    <Icon name="check_circle" size={15} filled className="text-primary" />
                  </div>
                  <div className="m3-label-small text-on-surface-variant">
                    WhatsApp Business AI &bull; {activeSession?.phone || 'Sandbox Session'}
                  </div>
                </div>
              </div>

              {/* Quick Persona Auto-Fill Demos */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-on-surface-variant mr-1">
                  Run Demo:
                </span>
                {PERSONA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={sending || runningPreset !== null}
                    onClick={() => handleRunPersonaDemo(preset)}
                    data-testid={`whatsapp-preset-${preset.id}`}
                    className="px-2.5 py-1 rounded-md border border-outline-variant bg-surface hover:bg-primary-container hover:text-on-primary-container hover:border-primary/40 text-xs font-medium text-on-surface-variant transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {runningPreset === preset.id ? 'Running...' : preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation Thread */}
            <div
              ref={chatContainerRef}
              className="p-4 sm:p-5 space-y-3.5 h-[470px] overflow-y-auto bg-surface"
              data-testid="whatsapp-chat-thread"
            >
              {activeSession?.messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    data-testid={isUser ? 'whatsapp-msg-user' : 'whatsapp-msg-assistant'}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm border ${
                        isUser
                          ? 'bg-primary-container text-on-primary-container border-primary/30 rounded-br-sm'
                          : 'bg-surface-container-low text-on-surface border-outline-variant/70 rounded-bl-sm'
                      }`}
                    >
                      <div className="space-y-0.5">
                        {renderWhatsAppFormattedBody(msg.body, onOpenStory)}
                      </div>
                      <div className="mt-1.5 text-[10px] font-mono text-on-surface-variant/80 text-right tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}

              {(sending || runningPreset) && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-sm px-4 py-3 bg-surface-container-low border border-outline-variant/60 text-xs text-on-surface-variant flex items-center gap-2">
                    <Icon name="auto_awesome" size={15} className="text-primary animate-pulse" />
                    <span>
                      {currentStep === 'ask_passions' || runningPreset
                        ? 'Analyzing your profile and matching Top 5 PREBO problems...'
                        : 'PREBO Concierge is typing...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Contextual Quick Replies */}
            {suggestions.length > 0 && (
              <div className="px-4 py-2.5 bg-surface-container/60 border-t border-outline-variant/50 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-on-surface-variant mr-1">
                  Quick reply:
                </span>
                {suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={sending || runningPreset !== null}
                    onClick={() => handleSendMessage(suggestion)}
                    className="text-left text-xs px-2.5 py-1 rounded-md bg-surface border border-outline-variant/70 text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-50 max-w-full truncate"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {/* Error Notice */}
            {errorMsg && (
              <div className="px-4 py-2 bg-error-container text-on-error-container text-xs flex items-center justify-between">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="ml-2 underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Chat Input Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3.5 bg-surface-container-low border-t border-outline-variant/60 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={sending || runningPreset !== null}
                placeholder={
                  currentStep === 'completed'
                    ? 'Reply 1–5 for a deep dive, refine your focus, or type "restart"...'
                    : 'Type your WhatsApp reply...'
                }
                className="flex-1 h-11 px-4 rounded-xl bg-surface border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none transition-colors"
                data-testid="whatsapp-chat-input"
              />
              <Button
                type="submit"
                variant="filled"
                disabled={!inputText.trim() || sending || runningPreset !== null}
                icon={<Icon name="send" size={16} />}
                data-testid="whatsapp-send-btn"
              >
                Send
              </Button>
            </form>
          </section>

          {/* Right 5 Columns: Profile Matrix, Webhook Endpoints & Sessions */}
          <aside className="lg:col-span-5 min-w-0 space-y-5">
            {/* 1. Extracted Discovery Profile */}
            <div
              className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-5 space-y-4"
              data-testid="whatsapp-profile-panel"
            >
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant/50">
                <h2 className="m3-title-medium font-semibold text-on-surface flex items-center gap-2">
                  <Icon name="person" size={18} className="text-primary" />
                  <span>Captured User Profile</span>
                </h2>
                <span className="font-mono text-xs text-on-surface-variant">
                  {activeSession?.step === 'completed'
                    ? activeSession.poweredByAI
                      ? 'AI Ranked'
                      : 'Precision Matched'
                    : 'Collecting'}
                </span>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="p-3 rounded-xl bg-surface border border-outline-variant/50">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant mb-1">
                    1. Problems to Solve
                  </dt>
                  <dd className="text-on-surface">
                    {activeSession?.profile.problems || (
                      <span className="text-on-surface-variant/70 italic">Awaiting response...</span>
                    )}
                  </dd>
                </div>

                <div className="p-3 rounded-xl bg-surface border border-outline-variant/50">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant mb-1">
                    2. Sectors &amp; Domains
                  </dt>
                  <dd className="text-on-surface">
                    {activeSession?.profile.sectors || (
                      <span className="text-on-surface-variant/70 italic">Awaiting response...</span>
                    )}
                  </dd>
                </div>

                <div className="p-3 rounded-xl bg-surface border border-outline-variant/50">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant mb-1">
                    3. Skills &amp; Strengths
                  </dt>
                  <dd className="text-on-surface">
                    {activeSession?.profile.skills || (
                      <span className="text-on-surface-variant/70 italic">Awaiting response...</span>
                    )}
                  </dd>
                </div>

                <div className="p-3 rounded-xl bg-surface border border-outline-variant/50">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant mb-1">
                    4. Passions &amp; Exploration
                  </dt>
                  <dd className="text-on-surface">
                    {activeSession?.profile.passions || (
                      <span className="text-on-surface-variant/70 italic">Awaiting response...</span>
                    )}
                  </dd>
                </div>
              </dl>

              {activeSession?.profile.summary && (
                <div className="p-3 rounded-xl bg-primary-container/60 border border-primary/30 text-xs text-on-primary-container leading-relaxed">
                  <strong className="font-semibold">AI Analysis: </strong>
                  {activeSession.profile.summary}
                </div>
              )}
            </div>

            {/* 2. Production WhatsApp Webhooks Panel */}
            <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant/50">
                <h2 className="m3-title-medium font-semibold text-on-surface flex items-center gap-2">
                  <Icon name="bolt" size={18} className="text-primary" />
                  <span>WhatsApp Business Webhooks</span>
                </h2>
                <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                  {status?.total_problems_indexed ?? 0} problems indexed
                </span>
              </div>

              <div className="space-y-3">
                {/* Twilio Endpoint */}
                <div className="p-3 rounded-xl bg-surface border border-outline-variant/50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface">
                      Twilio WhatsApp Webhook (POST)
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {status?.twilio_configured ? 'Live' : 'Sandbox Ready'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-[11px] font-mono text-on-surface-variant bg-surface-container px-2.5 py-1.5 rounded-md truncate">
                      {status?.twilio_webhook_url || '/api/whatsapp/webhook'}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'twilio',
                          status?.twilio_webhook_url || `${window.location.origin}/api/whatsapp/webhook`
                        )
                      }
                      className="p-1.5 rounded-md border border-outline-variant hover:border-primary text-on-surface-variant hover:text-primary cursor-pointer"
                      title="Copy Twilio webhook URL"
                    >
                      <Icon name={copiedKey === 'twilio' ? 'check' : 'content_copy'} size={15} />
                    </button>
                  </div>
                </div>

                {/* Meta Cloud API Endpoint */}
                <div className="p-3 rounded-xl bg-surface border border-outline-variant/50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface">
                      Meta Cloud API Webhook (GET / POST)
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {status?.meta_configured ? 'Live' : 'Sandbox Ready'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-[11px] font-mono text-on-surface-variant bg-surface-container px-2.5 py-1.5 rounded-md truncate">
                      {status?.meta_webhook_url || '/api/whatsapp/meta-webhook'}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'meta',
                          status?.meta_webhook_url || `${window.location.origin}/api/whatsapp/meta-webhook`
                        )
                      }
                      className="p-1.5 rounded-md border border-outline-variant hover:border-primary text-on-surface-variant hover:text-primary cursor-pointer"
                      title="Copy Meta webhook URL"
                    >
                      <Icon name={copiedKey === 'meta' ? 'check' : 'content_copy'} size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-on-surface-variant leading-relaxed">
                Point your Twilio WhatsApp Sandbox or Meta Business App webhook to either endpoint above. Every incoming user message runs this exact 4-question AI discovery and Top 5 matching workflow automatically.
              </p>
            </div>

            {/* 3. Recent Sessions */}
            {sessions.length > 0 && (
              <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-5 space-y-3">
                <h2 className="m3-title-small font-semibold text-on-surface pb-2 border-b border-outline-variant/50">
                  Recent WhatsApp Sessions ({sessions.length})
                </h2>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {sessions.slice(0, 8).map((sess) => {
                    const isSelected = activeSession?.id === sess.id;
                    return (
                      <div
                        key={sess.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-primary-container/50 border-primary/40'
                            : 'bg-surface border-outline-variant/50 hover:bg-surface-container'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveSession(sess)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-on-surface truncate">
                            {sess.displayName} &middot; {sess.channel.toUpperCase()}
                          </div>
                          <div className="text-[11px] font-mono text-on-surface-variant truncate">
                            {sess.step === 'completed'
                              ? `Matched ${sess.matchedProblems.length} problems`
                              : `Step: ${sess.step.replace('ask_', '')}`}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(sess.id)}
                          aria-label="Delete session"
                          className="p-1 text-on-surface-variant hover:text-error cursor-pointer"
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Full-Width Top 5 Matched Problems Showcase */}
        {matchedProblems.length > 0 && (
          <section
            className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-6 space-y-5"
            data-testid="whatsapp-matched-problems"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/50">
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
                  Delivered via WhatsApp &bull; Top {matchedProblems.length} Matches
                </div>
                <h2 className="m3-headline-small font-semibold text-on-surface mt-1">
                  Personalised Problems Matched to {activeSession?.displayName || 'Your Profile'}
                </h2>
              </div>
              <span className="font-mono text-xs text-on-surface-variant">
                Click any Problem Link to inspect full briefing &amp; Opportunity Radar
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
              {matchedProblems.map((problem, index) => (
                <article
                  key={problem.storyId}
                  data-testid={`whatsapp-problem-card-${index}`}
                  className="flex flex-col justify-between bg-surface border border-outline-variant/60 hover:border-primary/60 rounded-xl p-4 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-bold text-primary tabular-nums">#{index + 1}</span>
                      <span className="text-on-surface-variant tabular-nums">
                        {problem.relevanceScore}% match
                      </span>
                    </div>

                    <h3 className="m3-title-small font-semibold text-on-surface leading-snug">
                      {problem.title}
                    </h3>

                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {problem.briefDescription}
                    </p>

                    {/* Domain Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {problem.domainTags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-container text-on-surface-variant border border-outline-variant/50"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-outline-variant/40 space-y-2.5">
                    {problem.sources.length > 0 && (
                      <div className="text-[11px] text-on-surface-variant truncate">
                        Sources: <span className="text-on-surface">{problem.sources.join(', ')}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenStory(problem.storyId)}
                        data-testid={`whatsapp-problem-link-${index}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        <span>Open Problem Page</span>
                        <Icon name="open_in_new" size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(`prob-${index}`, problem.problemLink)}
                        className="p-1 rounded text-on-surface-variant hover:text-primary cursor-pointer"
                        title="Copy direct problem link"
                      >
                        <Icon
                          name={copiedKey === `prob-${index}` ? 'check' : 'content_copy'}
                          size={14}
                        />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
