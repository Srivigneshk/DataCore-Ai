import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Download,
  Edit3,
  Plus,
  Bookmark,
  Trash2,
  MessageSquare,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { apiFetch, getPdfDownloadUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const CustomerDashboardPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [requirements, setRequirements] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [savedConfigs, setSavedConfigs] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [consultForm, setConsultForm] = useState({ companyName: '', preferredTier: 'balanced', message: '' });
  const [consultStatus, setConsultStatus] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [reqRes, recRes, cfgRes, enqRes] = await Promise.all([
        apiFetch<{ requirements: any[] }>('/api/requirements'),
        apiFetch<{ recommendations: any[] }>('/api/recommendations'),
        apiFetch<{ savedConfigs: any[] }>('/api/recommendations/saved-configs/list'),
        apiFetch<{ enquiries: any[] }>('/api/recommendations/consultation/list'),
      ]);
      setRequirements(reqRes.requirements);
      setRecommendations(recRes.recommendations);
      setSavedConfigs(cfgRes.savedConfigs);
      setEnquiries(enqRes.enquiries);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      loadAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="glass-panel rounded-2xl p-10">
          <h1 className="text-2xl font-bold text-white">Customer Infrastructure Dashboard</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in (or use One-Click Demo Customer access) to manage saved requirements, PDF proposals, and consultations.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-500"
          >
            Sign In to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const runAnalysisForRequirement = async (requirementId: number) => {
    const res = await apiFetch<{ recommendationId: number }>('/api/recommendations/analyze', {
      method: 'POST',
      body: JSON.stringify({ requirementId }),
    });
    navigate(`/analysis/${res.recommendationId}`);
  };

  const deleteSavedConfig = async (id: number) => {
    await apiFetch(`/api/recommendations/saved-configs/${id}`, { method: 'DELETE' });
    setSavedConfigs((prev) => prev.filter((c) => c.id !== id));
  };

  const submitConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = await apiFetch<{ enquiry: any }>('/api/recommendations/consultation', {
      method: 'POST',
      body: JSON.stringify({
        customerName: user.fullName,
        customerEmail: user.email,
        companyName: consultForm.companyName || 'Enterprise Client',
        preferredTier: consultForm.preferredTier,
        message: consultForm.message,
      }),
    });
    setEnquiries((prev) => [res.enquiry, ...prev]);
    setConsultForm({ companyName: '', preferredTier: 'balanced', message: '' });
    setConsultStatus('Consultation request logged and notification sent.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Customer Workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Welcome, {user?.fullName}</h1>
        </div>
        <Link
          to="/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          <Plus className="h-4 w-4" /> New Infrastructure Requirement
        </Link>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading your infrastructure portfolio...</p>
      ) : (
        <>
          {/* Submitted Requirements */}
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
              <FileText className="h-5 w-5 text-cyan-400" /> Submitted &amp; Saved Requirements ({requirements.length})
            </h2>
            {requirements.length === 0 ? (
              <p className="text-sm text-slate-400">No requirements submitted yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {requirements.map((r) => (
                  <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-white">{r.project_name}</h3>
                        <p className="text-xs text-slate-400">{r.company_name} • {r.workloads?.primary}</p>
                      </div>
                      <span className="rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-cyan-300">
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xs text-slate-300">
                      Budget: ${Number(r.budget_reqs?.initialBudgetUsd || 0).toLocaleString()} • {r.performance_reqs?.memoryGb} GB RAM • {r.performance_reqs?.storageTb} TB
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={`/wizard?editId=${r.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Link>
                      <button
                        onClick={() => runAnalysisForRequirement(r.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600/25 border border-blue-500/40 px-3 py-1.5 text-xs font-semibold text-blue-200 hover:bg-blue-600/35"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Analyze / Regenerate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* AI Recommendations History */}
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white mb-4">AI Recommendations &amp; PDF Reports ({recommendations.length})</h2>
            {recommendations.length === 0 ? (
              <p className="text-sm text-slate-400">Run an analysis on any requirement above to generate a 3-tier blueprint.</p>
            ) : (
              <div className="space-y-3">
                {recommendations.map((rec) => (
                  <div key={rec.id} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/75 p-4 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-bold text-white">{rec.project_name} (Blueprint #{rec.id})</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Balanced Option: {rec.option_balanced?.processor?.model} {rec.option_balanced?.gpu ? `+ ${rec.option_balanced.gpu.model}` : ''} • Est. $
                        {Number(rec.option_balanced?.metrics?.estimatedTotalInitialUsd || 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/analysis/${rec.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> View 3-Tier Comparison
                      </Link>
                      <a
                        href={getPdfDownloadUrl(rec.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF Report
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Saved Hardware Configurations */}
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
              <Bookmark className="h-5 w-5 text-cyan-400" /> Saved Hardware Configurations ({savedConfigs.length})
            </h2>
            {savedConfigs.length === 0 ? (
              <p className="text-sm text-slate-400">No configurations bookmarked yet. Save any Option A/B/C from an Analysis Report.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {savedConfigs.map((cfg) => (
                  <div key={cfg.id} className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 flex justify-between items-start gap-3">
                    <div>
                      <p className="font-bold text-white">{cfg.title}</p>
                      <p className="text-xs text-cyan-300 mt-1">
                        {cfg.configuration?.processor?.model} {cfg.configuration?.gpu ? `+ ${cfg.configuration.gpu.model}` : ''}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Est. ${Number(cfg.configuration?.metrics?.estimatedTotalInitialUsd || 0).toLocaleString()}
                      </p>
                    </div>
                    <button onClick={() => deleteSavedConfig(cfg.id)} className="text-slate-500 hover:text-rose-400" aria-label="Delete saved config">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Request Consultation & Tracking */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                <MessageSquare className="h-5 w-5 text-cyan-400" /> Request Architect Consultation
              </h2>
              <form onSubmit={submitConsultation} className="space-y-3 text-sm">
                <input
                  required
                  value={consultForm.companyName}
                  onChange={(e) => setConsultForm({ ...consultForm, companyName: e.target.value })}
                  placeholder="Company / Organization Name"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-white"
                />
                <select
                  value={consultForm.preferredTier}
                  onChange={(e) => setConsultForm({ ...consultForm, preferredTier: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-white"
                >
                  <option value="budget">Option A – Budget Optimized</option>
                  <option value="balanced">Option B – Balanced Performance</option>
                  <option value="high_performance">Option C – High Performance</option>
                </select>
                <textarea
                  rows={3}
                  required
                  value={consultForm.message}
                  onChange={(e) => setConsultForm({ ...consultForm, message: e.target.value })}
                  placeholder="Tell us about deployment timeline, rack space, or OEM quotes needed..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-white"
                />
                {consultStatus && <p className="text-xs text-emerald-400">{consultStatus}</p>}
                <button className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-500">
                  Submit Consultation Enquiry
                </button>
              </form>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-4">My Consultation Enquiries ({enquiries.length})</h2>
              <div className="space-y-3">
                {enquiries.map((e) => (
                  <div key={e.id} className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{e.company_name} ({e.preferred_tier})</span>
                      <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 uppercase text-cyan-300">{e.status}</span>
                    </div>
                    <p className="mt-1.5 text-slate-300">{e.message}</p>
                    {e.admin_notes && <p className="mt-1.5 text-emerald-300">Architect Note: {e.admin_notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
