import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Cpu,
  Gauge,
  Server,
  Wallet,
  Check,
  ChevronRight,
  ChevronLeft,
  Save,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { RequirementInput } from '../types';

const WORKLOAD_OPTIONS = [
  'Artificial Intelligence and Machine Learning',
  'Cloud Computing',
  'Virtualization',
  'Database Management',
  'High-Performance Computing',
  'Video Rendering',
  'Big Data Analytics',
  'Web Hosting',
  'Enterprise Applications',
];

const VENDOR_OPTIONS = ['Intel', 'AMD', 'NVIDIA', 'No Preference'];

const STEP_META = [
  { id: 1, title: 'Business Info', icon: Building2 },
  { id: 2, title: 'Workloads', icon: Cpu },
  { id: 3, title: 'Performance', icon: Gauge },
  { id: 4, title: 'Infrastructure', icon: Server },
  { id: 5, title: 'Budget', icon: Wallet },
];

export const IntakeWizardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('editId');

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [missingQuestions, setMissingQuestions] = useState<string[]>([]);

  const [form, setForm] = useState<RequirementInput>({
    companyName: '',
    industry: 'Technology & AI',
    businessType: 'Mid-Market Enterprise',
    contactName: user?.fullName || '',
    contactEmail: user?.email || '',
    contactPhone: '',
    projectName: '',
    workloads: {
      selected: ['Artificial Intelligence and Machine Learning'],
      primary: 'Artificial Intelligence and Machine Learning',
      notes: '',
    },
    performanceReqs: {
      expectedUsers: 1500,
      concurrentWorkloads: 60,
      processingPowerTier: 'High (Multi-GPU AI)',
      memoryGb: 1024,
      storageTb: 40,
      networkBandwidthGbps: 200,
      expectedUptime: '99.99%',
      latencyRequirementMs: 25,
    },
    infrastructureReqs: {
      dataCenterSize: 'medium',
      serverFormFactor: 'Rack',
      deploymentModel: 'on-premises',
      scalabilityHorizon: '2-3x expansion over 24 months',
      maxRackPowerKw: 30,
      coolingAvailable: 'air',
    },
    budgetReqs: {
      initialBudgetUsd: 120000,
      monthlyOperatingUsd: 4500,
      preferredVendors: ['NVIDIA', 'AMD'],
      expansionBudgetUsd: 50000,
      currency: 'USD',
    },
  });

  useEffect(() => {
    if (user && !form.contactEmail) {
      setForm((prev) => ({
        ...prev,
        contactName: prev.contactName || user.fullName,
        contactEmail: prev.contactEmail || user.email,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!editId) return;
    apiFetch<{ requirement: any }>(`/api/requirements/${editId}`)
      .then((res) => {
        const r = res.requirement;
        setForm({
          companyName: r.company_name || '',
          industry: r.industry || 'Technology',
          businessType: r.business_type || 'Enterprise',
          contactName: r.contact_name || '',
          contactEmail: r.contact_email || '',
          contactPhone: r.contact_phone || '',
          projectName: r.project_name || '',
          workloads: r.workloads,
          performanceReqs: r.performance_reqs,
          infrastructureReqs: r.infrastructure_reqs,
          budgetReqs: r.budget_reqs,
        });
        setStatusBanner(`Loaded saved requirement #${editId} for editing.`);
      })
      .catch((err) => setError(err.message));
  }, [editId]);

  const toggleWorkload = (w: string) => {
    setForm((prev) => {
      const exists = prev.workloads.selected.includes(w);
      const next = exists ? prev.workloads.selected.filter((x) => x !== w) : [...prev.workloads.selected, w];
      return {
        ...prev,
        workloads: {
          ...prev.workloads,
          selected: next,
          primary: next.includes(prev.workloads.primary) ? prev.workloads.primary : next[0] || '',
        },
      };
    });
  };

  const toggleVendor = (v: string) => {
    setForm((prev) => {
      const exists = prev.budgetReqs.preferredVendors.includes(v);
      const next = exists
        ? prev.budgetReqs.preferredVendors.filter((x) => x !== v)
        : [...prev.budgetReqs.preferredVendors, v];
      return { ...prev, budgetReqs: { ...prev.budgetReqs, preferredVendors: next } };
    });
  };

  const handleSaveDraft = async () => {
    setError(null);
    setStatusBanner(null);
    setSavingDraft(true);
    try {
      const payload = {
        ...form,
        companyName: form.companyName || 'Draft Organization',
        contactName: form.contactName || 'Architect',
        contactEmail: form.contactEmail || 'architect@datacore.ai',
        projectName: form.projectName || 'Draft Infrastructure Plan',
        status: 'draft' as const,
      };
      if (editId) {
        await apiFetch(`/api/requirements/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setStatusBanner('Requirements updated and saved.');
      } else {
        const res = await apiFetch<{ requirement: { id: number } }>('/api/requirements', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setStatusBanner(`Draft saved (Requirement #${res.requirement.id}). You can resume anytime from your Dashboard.`);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingDraft(false);
    }
  };

  const handleAnalyze = async (forceProceed = false) => {
    setError(null);
    setMissingQuestions([]);

    // Completeness check before final recommendation (Section 13)
    const missing: string[] = [];
    if (!form.companyName.trim()) missing.push('Please enter your Company Name in Step 1.');
    if (!form.projectName.trim()) missing.push('Please enter a Project Name in Step 1.');
    if (form.workloads.selected.length === 0) missing.push('Select at least one Workload in Step 2.');
    if (form.performanceReqs.memoryGb <= 0) missing.push('Specify required system RAM (GB) in Step 3.');
    if (form.performanceReqs.storageTb <= 0) missing.push('Specify required storage capacity (TB) in Step 3.');
    if (form.budgetReqs.initialBudgetUsd <= 0) missing.push('Enter your initial hardware budget in Step 5.');

    if (missing.length > 0 && !forceProceed) {
      setMissingQuestions(missing);
      return;
    }

    setSubmitting(true);
    try {
      let requirementId = editId ? Number(editId) : undefined;
      const reqPayload = {
        ...form,
        companyName: form.companyName || 'Enterprise Client',
        contactName: form.contactName || 'Solutions Architect',
        contactEmail: form.contactEmail || 'client@datacore.ai',
        projectName: form.projectName || 'DATACORE Infrastructure Plan',
        status: 'submitted' as const,
      };

      if (editId) {
        await apiFetch(`/api/requirements/${editId}`, { method: 'PUT', body: JSON.stringify(reqPayload) });
      } else {
        const saved = await apiFetch<{ requirement: { id: number } }>('/api/requirements', {
          method: 'POST',
          body: JSON.stringify(reqPayload),
        });
        requirementId = saved.requirement.id;
      }

      const rec = await apiFetch<{ recommendationId: number }>('/api/recommendations/analyze', {
        method: 'POST',
        body: JSON.stringify({ requirementId }),
      });

      navigate(`/analysis/${rec.recommendationId}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Multi-Step Requirement Intake</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Infrastructure Requirements Wizard</h1>
        </div>
        <button
          onClick={handleSaveDraft}
          disabled={savingDraft}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-500/50 transition"
        >
          <Save className="h-4 w-4 text-cyan-400" />
          {savingDraft ? 'Saving...' : editId ? 'Update Saved Draft' : 'Save Draft for Later'}
        </button>
      </div>

      {/* Stepper */}
      <div className="mb-8 grid grid-cols-5 gap-2">
        {STEP_META.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                active
                  ? 'border-cyan-400/60 bg-blue-600/20 text-cyan-200'
                  : done
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white'
              }`}
            >
              {done ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
              <span className="hidden sm:inline">{s.title}</span>
            </button>
          );
        })}
      </div>

      {statusBanner && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {statusBanner}
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}
      {missingQuestions.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-amber-200">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Incomplete Requirements Detected — Clarifying Questions
          </div>
          <ul className="mt-2 list-disc pl-5 space-y-1 text-xs text-amber-100">
            {missingQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => handleAnalyze(true)}
              className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
            >
              Generate Preliminary Analysis Anyway
            </button>
          </div>
        </div>
      )}

      <div className="glass-panel rounded-2xl p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-white">1. Business &amp; Project Information</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Company Name *</label>
                <input
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g., NexusAI Labs"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Project Name *</label>
                <input
                  value={form.projectName}
                  onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                  placeholder="e.g., Enterprise LLM Training Pod"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Industry</label>
                <input
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Business Type</label>
                <select
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option>Startup / AI Lab</option>
                  <option>Mid-Market Enterprise</option>
                  <option>Global Enterprise</option>
                  <option>Cloud / Hosting Provider</option>
                  <option>Research / University</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contact Name</label>
                <input
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contact Email</label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contact Phone (Optional)</label>
                <input
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  placeholder="+1 / +91 ..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-white">2. Workload Requirements</h2>
            <p className="text-sm text-slate-400">Select all workloads this data center infrastructure will serve.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {WORKLOAD_OPTIONS.map((w) => {
                const selected = form.workloads.selected.includes(w);
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => toggleWorkload(w)}
                    className={`rounded-xl border p-3.5 text-left text-sm font-medium transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{w}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-cyan-400" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Primary Priority Workload</label>
                <select
                  value={form.workloads.primary}
                  onChange={(e) => setForm({ ...form, workloads: { ...form.workloads, primary: e.target.value } })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {(form.workloads.selected.length > 0 ? form.workloads.selected : WORKLOAD_OPTIONS).map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Workload Notes (Model Size / Framework)</label>
                <input
                  value={form.workloads.notes}
                  onChange={(e) => setForm({ ...form, workloads: { ...form.workloads, notes: e.target.value } })}
                  placeholder="e.g., Llama 3 70B LoRA, PostgreSQL HA, Kubernetes"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-white">3. Performance &amp; SLA Requirements</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Expected Concurrent Users</label>
                <input
                  type="number"
                  value={form.performanceReqs.expectedUsers}
                  onChange={(e) =>
                    setForm({ ...form, performanceReqs: { ...form.performanceReqs, expectedUsers: Number(e.target.value) } })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Concurrent Workloads / Jobs</label>
                <input
                  type="number"
                  value={form.performanceReqs.concurrentWorkloads}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      performanceReqs: { ...form.performanceReqs, concurrentWorkloads: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Required Processing Power Tier</label>
                <select
                  value={form.performanceReqs.processingPowerTier}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      performanceReqs: { ...form.performanceReqs, processingPowerTier: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option>Standard General Compute</option>
                  <option>Balanced Enterprise</option>
                  <option>High (Multi-GPU AI)</option>
                  <option>Extreme HPC / Foundation Model Scale</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Total Cluster Memory (GB)</label>
                <input
                  type="number"
                  value={form.performanceReqs.memoryGb}
                  onChange={(e) =>
                    setForm({ ...form, performanceReqs: { ...form.performanceReqs, memoryGb: Number(e.target.value) } })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Storage Capacity (TB)</label>
                <input
                  type="number"
                  value={form.performanceReqs.storageTb}
                  onChange={(e) =>
                    setForm({ ...form, performanceReqs: { ...form.performanceReqs, storageTb: Number(e.target.value) } })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Network Bandwidth (Gbps)</label>
                <select
                  value={form.performanceReqs.networkBandwidthGbps}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      performanceReqs: { ...form.performanceReqs, networkBandwidthGbps: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option value={25}>25 Gbps Ethernet</option>
                  <option value={100}>100 Gbps Ethernet / RoCEv2</option>
                  <option value={200}>200 Gbps High-Speed Fabric</option>
                  <option value={400}>400 Gbps NDR InfiniBand / Spectrum-X</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Expected Uptime SLA</label>
                <select
                  value={form.performanceReqs.expectedUptime}
                  onChange={(e) =>
                    setForm({ ...form, performanceReqs: { ...form.performanceReqs, expectedUptime: e.target.value } })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option>99.9%</option>
                  <option>99.95%</option>
                  <option>99.99%</option>
                  <option>99.999%</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Max Latency Target (ms)</label>
                <input
                  type="number"
                  value={form.performanceReqs.latencyRequirementMs}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      performanceReqs: { ...form.performanceReqs, latencyRequirementMs: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-white">4. Infrastructure &amp; Facility Constraints</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Data Center Scale</label>
                <select
                  value={form.infrastructureReqs.dataCenterSize}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      infrastructureReqs: { ...form.infrastructureReqs, dataCenterSize: e.target.value as any },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option value="small">Small (1-2 Racks / Edge Pod)</option>
                  <option value="medium">Medium (3-10 Racks / Enterprise Core)</option>
                  <option value="large">Large (10+ Racks / AI Factory)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Server Form Factor Preference</label>
                <select
                  value={form.infrastructureReqs.serverFormFactor}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      infrastructureReqs: { ...form.infrastructureReqs, serverFormFactor: e.target.value as any },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option value="Rack">Rack Servers (1U / 2U / 4U / 6U)</option>
                  <option value="Blade">Blade / Modular Frame</option>
                  <option value="Any">No Preference</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Deployment Model</label>
                <select
                  value={form.infrastructureReqs.deploymentModel}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      infrastructureReqs: { ...form.infrastructureReqs, deploymentModel: e.target.value as any },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option value="on-premises">On-Premises Private Data Center</option>
                  <option value="hybrid">Hybrid (On-Prem + Cloud Burst)</option>
                  <option value="cloud">Dedicated Bare-Metal Cloud / Colo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Cooling Infrastructure</label>
                <select
                  value={form.infrastructureReqs.coolingAvailable}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      infrastructureReqs: { ...form.infrastructureReqs, coolingAvailable: e.target.value as any },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                >
                  <option value="air">Standard Air Cooling Only</option>
                  <option value="liquid">Direct Liquid Cooling (DLC) Ready</option>
                  <option value="both">Hybrid Air + Liquid Cooling</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Max Rack Power Envelope (kW)</label>
                <input
                  type="number"
                  value={form.infrastructureReqs.maxRackPowerKw}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      infrastructureReqs: { ...form.infrastructureReqs, maxRackPowerKw: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Future Scalability Horizon</label>
                <input
                  value={form.infrastructureReqs.scalabilityHorizon}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      infrastructureReqs: { ...form.infrastructureReqs, scalabilityHorizon: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-white">5. Budget &amp; Vendor Preferences</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Initial Hardware Budget (USD) — ≈ ₹{Math.round(form.budgetReqs.initialBudgetUsd * 85).toLocaleString('en-IN')}
                </label>
                <input
                  type="number"
                  value={form.budgetReqs.initialBudgetUsd}
                  onChange={(e) =>
                    setForm({ ...form, budgetReqs: { ...form.budgetReqs, initialBudgetUsd: Number(e.target.value) } })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Monthly Operating Budget (USD)</label>
                <input
                  type="number"
                  value={form.budgetReqs.monthlyOperatingUsd}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      budgetReqs: { ...form.budgetReqs, monthlyOperatingUsd: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Future Expansion Budget (USD)</label>
                <input
                  type="number"
                  value={form.budgetReqs.expansionBudgetUsd}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      budgetReqs: { ...form.budgetReqs, expansionBudgetUsd: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Preferred Silicon Vendors</label>
                <div className="flex flex-wrap gap-2">
                  {VENDOR_OPTIONS.map((v) => {
                    const active = form.budgetReqs.preferredVendors.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => toggleVendor(v)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-6">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 disabled:opacity-40 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition"
            >
              Next Step <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleAnalyze(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-60 transition"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Running AI Hardware Analysis...' : 'Generate 3-Tier Hardware Analysis'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
