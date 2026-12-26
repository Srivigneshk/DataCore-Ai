import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bot,
  Send,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Award,
  Download,
  Calculator,
  RotateCcw,
  SlidersHorizontal,
  Cpu,
  Zap,
  Server,
  ExternalLink,
} from 'lucide-react';
import { apiFetch, formatCurrency, getPdfDownloadUrl } from '../api/client';
import { DataBadge } from '../components/DataBadge';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  meta?: any;
}

const STARTER_PROMPTS = [
  'I need a data center for AI model training with a budget of ₹50 lakh. I want high GPU performance and room for future expansion.',
  'We are building an enterprise database and virtualization cluster for 3,000 users.',
  'Recommend the best liquid-cooled LLM fine-tuning cluster under $280,000.',
];

export const ConsultantPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialPrompt = (location.state as { initialPrompt?: string } | null)?.initialPrompt;
  const didRunInitial = useRef(false);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [extractedState, setExtractedState] = useState<any>(null);
  const [quickReplies, setQuickReplies] = useState<string[]>(STARTER_PROMPTS);
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        'Hello! I am the **DATACORE AI Architect**. Tell me what you want to build—your workloads, budget (USD or INR ₹), performance targets, or cooling limits.\n\n' +
        'I will analyze your requirements, ask any missing clarifying questions, and **decide the #1 best hardware configuration** from our verified Intel, AMD, and NVIDIA catalogue.',
    },
  ]);

  const sendPrompt = async (text: string, forceRecommend = false) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextHistory = messages.map((m) => ({ role: m.role, content: m.text }));
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch<any>('/api/consultant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          extractedState,
          forceRecommend,
        }),
      });

      setExtractedState(res.extractedState);
      if (res.extractedState?.currency === 'INR') setCurrency('INR');
      if (Array.isArray(res.quickReplies) && res.quickReplies.length > 0) {
        setQuickReplies(res.quickReplies);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.replyMarkdown,
          meta: res,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && !didRunInitial.current) {
      didRunInitial.current = true;
      sendPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  const resetChat = () => {
    setExtractedState(null);
    setQuickReplies(STARTER_PROMPTS);
    setMessages([
      {
        role: 'assistant',
        text: 'Started a fresh consultation. Tell me about your workloads, budget, and scalability goals so I can decide the best hardware stack for you.',
      },
    ]);
  };

  const readinessSteps = [
    Boolean(extractedState?.workloads?.length),
    Boolean(extractedState?.budgetUsd),
    Boolean(extractedState?.coolingAvailable || extractedState?.deploymentModel || extractedState?.wantsExpansion),
  ];
  const readinessPct = Math.round((readinessSteps.filter(Boolean).length / 3) * 100);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            Conversational Requirement Analyzer &amp; Decision Engine
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">AI Infrastructure Architect Chatbot</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataBadge kind="verified_spec" date="2026-12-22" />
          <DataBadge kind="ai_explanation" />
          <Link
            to="/wizard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-white transition"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Manual 5-Step Form
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Chatbot Window */}
        <div className="lg:col-span-8 glass-panel rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex-1 space-y-5 max-h-[62vh] overflow-y-auto pr-1">
            {messages.map((m, idx) => {
              const meta = m.meta;
              const bestOption =
                meta?.decision && meta?.analysis
                  ? meta.decision.bestTierKey === 'budget'
                    ? meta.analysis.optionBudget
                    : meta.decision.bestTierKey === 'high_performance'
                    ? meta.analysis.optionHighPerf
                    : meta.analysis.optionBalanced
                  : null;

              return (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`w-full max-w-3xl rounded-2xl p-4 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-blue-600/25 border border-blue-500/40 text-white ml-8'
                        : 'bg-slate-950/90 border border-slate-800 text-slate-200 mr-4'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-cyan-400">
                      <span className="flex items-center gap-1.5">
                        {m.role === 'assistant' ? (
                          <>
                            <Bot className="h-4 w-4" /> DATACORE AI Architect
                          </>
                        ) : (
                          'Your Requirements'
                        )}
                      </span>
                      {meta?.decision && (
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-[10px] text-emerald-300">
                          Best Fit Decided ({meta.decision.confidenceScore}/100)
                        </span>
                      )}
                    </div>

                    <div className="whitespace-pre-wrap text-[13px] text-slate-200">{m.text}</div>

                    {/* AI Decision Verdict Card */}
                    {meta?.decision && bestOption && (
                      <div className="mt-4 rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-[#0D1E42] to-[#070E21] p-4 space-y-4">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <div className="flex items-center gap-2">
                            <Award className="h-5 w-5 text-cyan-400 shrink-0" />
                            <h4 className="font-bold text-white text-sm">{meta.decision.verdictHeadline}</h4>
                          </div>
                          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setCurrency('USD')}
                              className={`rounded px-2 py-0.5 ${currency === 'USD' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                            >
                              USD
                            </button>
                            <button
                              type="button"
                              onClick={() => setCurrency('INR')}
                              className={`rounded px-2 py-0.5 ${currency === 'INR' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                            >
                              INR
                            </button>
                          </div>
                        </div>

                        {/* Score Comparison across Option A, B, C */}
                        <div className="grid gap-2 sm:grid-cols-3 text-xs">
                          {meta.decision.tierScores.map((t: any) => {
                            const isWinner = t.tierKey === meta.decision.bestTierKey;
                            return (
                              <div
                                key={t.tierKey}
                                className={`rounded-xl border p-2.5 ${
                                  isWinner
                                    ? 'border-cyan-400 bg-cyan-500/15 text-white'
                                    : 'border-slate-800 bg-slate-950/70 text-slate-400'
                                }`}
                              >
                                <div className="flex items-center justify-between font-semibold">
                                  <span className="truncate">{t.tierLabel.split('–')[0]}</span>
                                  <span className="font-mono text-cyan-300">{t.score}/100</span>
                                </div>
                                <p className="mt-1 font-mono text-xs text-slate-200">
                                  {formatCurrency(t.estimatedTotalUsd, currency, bestOption.costBreakdown.currencyRateInr)}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {/* Winning Hardware Snapshot */}
                        <div className="grid gap-2 sm:grid-cols-3 text-xs">
                          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
                            <p className="text-cyan-300 font-semibold flex items-center gap-1">
                              <Cpu className="h-3.5 w-3.5" /> CPU ({bestOption.processor.quantityTotal}x)
                            </p>
                            <p className="mt-1 font-bold text-white">{bestOption.processor.model}</p>
                            <p className="text-slate-400">{bestOption.processor.cores}C/{bestOption.processor.threads}T • {bestOption.processor.tdpWatts}W</p>
                          </div>
                          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
                            <p className="text-blue-300 font-semibold flex items-center gap-1">
                              <Zap className="h-3.5 w-3.5" /> GPU {bestOption.gpu ? `(${bestOption.gpu.quantityTotal}x)` : ''}
                            </p>
                            <p className="mt-1 font-bold text-white">{bestOption.gpu ? bestOption.gpu.model : 'CPU-Only Pod'}</p>
                            <p className="text-slate-400">
                              {bestOption.gpu ? `${bestOption.gpu.memoryGb}GB ${bestOption.gpu.memoryType}` : 'No discrete GPU'}
                            </p>
                          </div>
                          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
                            <p className="text-emerald-300 font-semibold flex items-center gap-1">
                              <Server className="h-3.5 w-3.5" /> Server ({bestOption.serverCount}x)
                            </p>
                            <p className="mt-1 font-bold text-white">{bestOption.server.model}</p>
                            <p className="text-slate-400">{bestOption.metrics.estimatedPowerKw} kW total</p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {meta.recommendationId && (
                            <>
                              <Link
                                to={`/analysis/${meta.recommendationId}`}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                              >
                                <ExternalLink className="h-3.5 w-3.5" /> Full 3-Tier Breakdown
                              </Link>
                              <a
                                href={getPdfDownloadUrl(meta.recommendationId)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                              >
                                <Download className="h-3.5 w-3.5" /> PDF Proposal
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate('/calculator', { state: { option: bestOption } })}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
                          >
                            <Calculator className="h-3.5 w-3.5 text-cyan-400" /> Adjust in Calculator
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Verified Citations */}
                    {meta?.citedHardware?.length > 0 && (
                      <div className="mt-3 border-t border-slate-800/80 pt-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                          Verified Catalogue Citations
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {meta.citedHardware.map((c: any) => (
                            <div key={c.model} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2 text-[11px]">
                              <p className="font-bold text-white flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3 text-emerald-400" /> {c.model}
                              </p>
                              <p className="text-slate-400">{c.specsSummary}</p>
                              <p className="font-mono text-cyan-300 mt-0.5">
                                ${Number(c.priceUsd).toLocaleString()} ({c.priceType}) • {c.verifiedDate}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="text-xs font-mono text-cyan-400 animate-pulse">
                Analyzing requirements, scoring Option A / B / C, and verifying silicon compatibility...
              </div>
            )}
          </div>

          {/* Suggested Quick Replies */}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-800/80 pt-3">
            {quickReplies.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendPrompt(q)}
                className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-left text-xs text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200 transition"
              >
                <Sparkles className="inline h-3 w-3 mr-1 text-cyan-400" />
                {q}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="mt-3 flex gap-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your workload, budget (e.g. ₹50 lakh or $150k), cooling, or expansion needs..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-bold text-white hover:brightness-110 disabled:opacity-60 transition"
            >
              <Send className="h-4 w-4" />
              Analyze
            </button>
          </form>
        </div>

        {/* Live Extracted Requirements & Decision Context Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Live Requirement Analysis</h2>
              <button
                type="button"
                onClick={resetChat}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Decision Readiness</span>
                <span className="font-mono text-cyan-300">{readinessPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${readinessPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <p className="text-slate-400">Detected Workloads</p>
                <p className="mt-1 font-semibold text-white">
                  {extractedState?.workloads?.length ? extractedState.workloads.join(', ') : 'Awaiting workload input...'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <p className="text-slate-400">Detected Budget</p>
                <p className="mt-1 font-mono font-semibold text-cyan-300">
                  {extractedState?.budgetUsd
                    ? `${extractedState.originalBudgetText || `$${extractedState.budgetUsd.toLocaleString()}`}`
                    : 'Not specified yet'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <p className="text-slate-400">Cooling</p>
                  <p className="mt-0.5 font-semibold text-white capitalize">
                    {extractedState?.coolingAvailable || 'Air (default)'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                  <p className="text-slate-400">Deployment</p>
                  <p className="mt-0.5 font-semibold text-white capitalize">
                    {extractedState?.deploymentModel || 'On-premises'}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <p className="text-slate-400">Priorities</p>
                <p className="mt-1 text-slate-200">
                  {[
                    extractedState?.wantsExpansion ? 'Future Expansion' : null,
                    extractedState?.prioritizeMaxPerformance ? 'High GPU Performance' : null,
                    extractedState?.prioritizeLowCost ? 'Cost Optimization' : null,
                  ]
                    .filter(Boolean)
                    .join(' • ') || 'Balanced Performance & TCO'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => sendPrompt('Please evaluate all requirements so far and decide the best configuration now.', true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600/25 border border-blue-500/40 px-4 py-2.5 text-xs font-bold text-blue-200 hover:bg-blue-600/35 transition"
            >
              Decide Best Architecture Now <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
