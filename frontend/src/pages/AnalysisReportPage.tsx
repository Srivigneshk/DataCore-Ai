import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Download,
  Bookmark,
  MessageSquare,
  Cpu,
  Zap,
  Server,
  HardDrive,
  Network,
  Thermometer,
  CheckCircle2,
  AlertCircle,
  Calculator,
  ArrowRight,
} from 'lucide-react';
import { apiFetch, formatCurrency, getPdfDownloadUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DataBadge } from '../components/DataBadge';
import type { AnalysisResult, RecommendedOption } from '../types';

export const AnalysisReportPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<any>(null);
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [showConsult, setShowConsult] = useState(false);
  const [consultTier, setConsultTier] = useState('balanced');
  const [consultMsg, setConsultMsg] = useState('');
  const [consultSuccess, setConsultSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    apiFetch<{ recommendation: any }>(`/api/recommendations/${id}`)
      .then((res) => setRecord(res.recommendation))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-slate-400">
        Loading infrastructure blueprint &amp; verified BOM...
      </div>
    );
  }

  if (!id || error || !record) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="glass-panel rounded-2xl p-10">
          <h1 className="text-2xl font-bold text-white">No Analysis Selected</h1>
          <p className="mt-2 text-sm text-slate-400">{error || 'Run the Requirement Intake Wizard to generate a 3-tier hardware blueprint.'}</p>
          <Link
            to="/analyze"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Start Your Infrastructure Analysis <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const analysis: AnalysisResult = {
    completenessStatus: record.completeness_status,
    clarifyingQuestions: record.clarifying_questions || [],
    optionBudget: record.option_budget,
    optionBalanced: record.option_balanced,
    optionHighPerf: record.option_high_perf,
    reasoningSummary: record.reasoning_summary,
  };

  const options: RecommendedOption[] = [
    analysis.optionBudget,
    analysis.optionBalanced,
    analysis.optionHighPerf,
  ];

  const handleSaveConfig = async (opt: RecommendedOption) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await apiFetch('/api/recommendations/save-config', {
        method: 'POST',
        body: JSON.stringify({
          recommendationId: Number(id),
          tier: opt.tierKey,
          title: `${record.project_name} — ${opt.tierLabel}`,
          configuration: opt,
          costBreakdown: opt.costBreakdown,
          notes: opt.aiWorkloadExplanation,
        }),
      });
      setSaveMsg(`Saved "${opt.tierLabel}" to your Customer Dashboard.`);
    } catch (err: any) {
      setSaveMsg(err.message);
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ emailNotification: { previewInfo?: string } }>('/api/recommendations/consultation', {
        method: 'POST',
        body: JSON.stringify({
          recommendationId: Number(id),
          customerName: user?.fullName || record.company_name || 'Enterprise Architect',
          customerEmail: user?.email || record.contact_email || 'client@datacore.ai',
          companyName: record.company_name || 'Enterprise Client',
          preferredTier: consultTier,
          message: consultMsg || `Requesting consultation for ${record.project_name} (${consultTier} tier).`,
        }),
      });
      setConsultSuccess(`Consultation request submitted! ${res.emailNotification?.previewInfo || ''}`);
      setConsultMsg('');
    } catch (err: any) {
      setConsultSuccess(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <DataBadge kind="verified_spec" date="2026-12-22" />
            <DataBadge kind="market_estimate" />
            <DataBadge kind="ai_explanation" />
          </div>
          <h1 className="text-3xl font-extrabold text-white">{record.project_name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {record.company_name} • Blueprint #{id} • {new Date(record.created_at).toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900 p-1 text-xs font-semibold">
            <button
              onClick={() => setCurrency('USD')}
              className={`rounded-lg px-3 py-1.5 ${currency === 'USD' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
            >
              USD ($)
            </button>
            <button
              onClick={() => setCurrency('INR')}
              className={`rounded-lg px-3 py-1.5 ${currency === 'INR' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
            >
              INR (₹)
            </button>
          </div>

          <a
            href={getPdfDownloadUrl(Number(id))}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 transition"
          >
            <Download className="h-4 w-4" />
            Download PDF Report
          </a>

          <button
            onClick={() => setShowConsult(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-bold text-white hover:brightness-110 transition"
          >
            <MessageSquare className="h-4 w-4" />
            Request Consultation
          </button>
        </div>
      </div>

      {/* Reasoning Summary */}
      <div className="glass-panel rounded-2xl p-5 mb-8">
        <p className="text-sm text-slate-300 leading-relaxed">{analysis.reasoningSummary}</p>
        {analysis.clarifyingQuestions.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
            <p className="font-bold mb-1">Recommended Clarifications for Final Sign-Off:</p>
            <ul className="list-disc pl-5 space-y-1">
              {analysis.clarifyingQuestions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {saveMsg && (
        <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {saveMsg}
        </div>
      )}

      {/* 3-Tier Configurations */}
      <div className="grid gap-6 lg:grid-cols-3">
        {options.map((opt) => {
          const isBalanced = opt.tierKey === 'balanced';
          return (
            <div
              key={opt.tierKey}
              className={`rounded-2xl p-6 flex flex-col justify-between border ${
                isBalanced
                  ? 'border-cyan-400/60 bg-gradient-to-b from-[#0C1938] to-[#060B18] glow-cyan'
                  : 'border-slate-800 bg-[#080F22]/90'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      isBalanced
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {opt.tierLabel}
                  </span>
                  {isBalanced && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Recommended</span>
                  )}
                </div>

                <p className="mt-3 text-xs text-slate-400 leading-relaxed">{opt.tagline}</p>

                {/* Primary KPI Block */}
                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Estimated Total Initial Investment</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                    {formatCurrency(opt.metrics.estimatedTotalInitialUsd, currency, opt.costBreakdown.currencyRateInr)}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>Power: {opt.metrics.estimatedPowerKw} kW</span>
                    <span>
                      Elec: {formatCurrency(opt.metrics.estimatedMonthlyElectricityUsd, currency, opt.costBreakdown.currencyRateInr)}/mo
                    </span>
                  </div>
                </div>

                {/* Hardware Components */}
                <div className="mt-5 space-y-3 text-xs">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                      <Cpu className="h-3.5 w-3.5" /> Processor ({opt.processor.quantityTotal}x)
                    </div>
                    <p className="mt-1 font-bold text-white">{opt.processor.model}</p>
                    <p className="text-slate-400">
                      {opt.processor.cores}C/{opt.processor.threads}T • {opt.processor.tdpWatts}W • {opt.processor.sourceName}
                    </p>
                    <p className="mt-1.5 text-slate-300 italic">Why: {opt.processor.whyRecommended}</p>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-blue-300">
                      <Zap className="h-3.5 w-3.5" /> GPU Accelerator {opt.gpu ? `(${opt.gpu.quantityTotal}x)` : ''}
                    </div>
                    {opt.gpu ? (
                      <>
                        <p className="mt-1 font-bold text-white">{opt.gpu.model}</p>
                        <p className="text-slate-400">
                          {opt.gpu.memoryGb}GB {opt.gpu.memoryType} • {opt.gpu.fp8Tflops} TFLOPS FP8 • {opt.gpu.tdpWatts}W
                        </p>
                        <p className="mt-1.5 text-slate-300 italic">Why: {opt.gpu.whyRecommended}</p>
                      </>
                    ) : (
                      <p className="mt-1 text-slate-400">CPU-only topology optimized for compute density &amp; cost.</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                      <Server className="h-3.5 w-3.5 text-cyan-400" /> Server Chassis ({opt.serverCount}x)
                    </div>
                    <p className="mt-1 font-semibold text-white">{opt.server.model}</p>
                    <p className="text-slate-400">{opt.server.whyRecommended}</p>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3 space-y-1.5 text-slate-300">
                    <p>
                      <span className="font-semibold text-white">Motherboard:</span> {opt.additionalHardware.motherboard}
                    </p>
                    <p>
                      <span className="font-semibold text-white">RAM ({opt.additionalHardware.ramCapacityTotalGb} GB):</span>{' '}
                      {opt.additionalHardware.ramConfiguration}
                    </p>
                    <p className="flex items-start gap-1">
                      <HardDrive className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                      <span>
                        <strong className="text-white">Storage ({opt.additionalHardware.storageCapacityTotalTb} TB):</strong>{' '}
                        {opt.additionalHardware.storageConfiguration}
                      </span>
                    </p>
                    <p className="flex items-start gap-1">
                      <Network className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                      <span>
                        <strong className="text-white">Network:</strong> {opt.additionalHardware.nicConfiguration} •{' '}
                        {opt.additionalHardware.fabricSwitch}
                      </span>
                    </p>
                    <p className="flex items-start gap-1">
                      <Thermometer className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                      <span>
                        <strong className="text-white">Power &amp; Cooling:</strong> {opt.additionalHardware.psuSystem} •{' '}
                        {opt.additionalHardware.coolingSolution}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                    <p className="font-semibold text-white">Scalability ({opt.metrics.scalabilityScore}/100)</p>
                    <p className="mt-1 text-slate-400">{opt.metrics.scalabilitySummary}</p>
                  </div>

                  <div className="space-y-1">
                    {opt.advantages.map((a) => (
                      <p key={a} className="flex items-start gap-1.5 text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" /> <span>{a}</span>
                      </p>
                    ))}
                    {opt.limitations.map((l) => (
                      <p key={l} className="flex items-start gap-1.5 text-amber-300">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> <span>{l}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2 border-t border-slate-800 pt-4">
                <button
                  onClick={() => handleSaveConfig(opt)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:border-cyan-400 transition"
                >
                  <Bookmark className="h-3.5 w-3.5 text-cyan-400" />
                  Save to Customer Dashboard
                </button>
                <button
                  onClick={() => navigate('/calculator', { state: { option: opt } })}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600/20 border border-blue-500/30 px-4 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-600/30 transition"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Customize Quantities in Calculator
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Consultation Modal */}
      {showConsult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6">
            <h3 className="text-xl font-bold text-white">Request Enterprise Architect Consultation</h3>
            <p className="mt-1 text-xs text-slate-400">
              Our solutions engineering team will review your verified BOM and OEM lead times.
            </p>
            <form onSubmit={handleConsultSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Preferred Architecture Tier</label>
                <select
                  value={consultTier}
                  onChange={(e) => setConsultTier(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="budget">Option A – Budget Optimized</option>
                  <option value="balanced">Option B – Balanced Performance</option>
                  <option value="high_performance">Option C – High Performance</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Deployment Notes / Questions</label>
                <textarea
                  rows={4}
                  required
                  value={consultMsg}
                  onChange={(e) => setConsultMsg(e.target.value)}
                  placeholder="Share timeline, rack power constraints, or OEM vendor preferences..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              {consultSuccess && <p className="text-xs text-emerald-400">{consultSuccess}</p>}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowConsult(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-500"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
