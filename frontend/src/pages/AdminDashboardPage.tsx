import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ShieldCheck, Plus, Trash2, Cpu, Zap, Server, DollarSign, Award, MessageSquare, FileText } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

type AdminTab = 'analytics' | 'processors' | 'gpus' | 'servers' | 'prices' | 'benchmarks' | 'enquiries' | 'requirements';

export const AdminDashboardPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<any>(null);
  const [processors, setProcessors] = useState<any[]>([]);
  const [gpus, setGpus] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [prices, setPrices] = useState<any[]>([]);
  const [benchmarks, setBenchmarks] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newProc, setNewProc] = useState({
    vendor: 'AMD',
    model: '',
    family: '5th Gen EPYC',
    architecture: 'Zen 5',
    socket: 'SP5',
    cores: 64,
    threads: 128,
    base_clock_ghz: 3.0,
    boost_clock_ghz: 4.2,
    l3_cache_mb: 256,
    memory_type: 'DDR5',
    memory_channels: 12,
    max_memory_speed_mts: 6400,
    max_memory_tb: 6,
    pcie_lanes: 128,
    tdp_watts: 360,
    perf_score_est: 88,
    source_name: 'Vendor Official Datasheet',
    unit_price: 7500,
  });

  const [newGpu, setNewGpu] = useState({
    vendor: 'NVIDIA',
    model: '',
    architecture: 'Blackwell',
    form_factor: 'PCIe Gen5',
    memory_gb: 96,
    memory_type: 'GDDR7',
    memory_bandwidth_tbps: 1.6,
    fp8_tflops: 2000,
    fp16_tflops: 1000,
    tdp_watts: 600,
    ai_suitability_score: 88,
    source_name: 'NVIDIA Datasheet',
    unit_price: 9000,
  });

  const [newServer, setNewServer] = useState({
    vendor: 'Supermicro',
    model: '',
    form_factor: 'Rack',
    rack_units: 4,
    socket_type: 'SP5',
    max_cpus: 2,
    max_gpus: 8,
    supported_gpu_form_factor: 'PCIe Gen5',
    base_chassis_usd: 8900,
  });

  const loadData = async () => {
    const [an, cat, pr, enq, reqs] = await Promise.all([
      apiFetch<any>('/api/admin/analytics'),
      apiFetch<any>('/api/hardware/catalog'),
      apiFetch<{ prices: any[] }>('/api/admin/prices'),
      apiFetch<{ enquiries: any[] }>('/api/admin/enquiries'),
      apiFetch<{ requirements: any[] }>('/api/admin/requirements'),
    ]);
    setAnalytics(an);
    setProcessors(cat.processors);
    setGpus(cat.gpus);
    setServers(cat.servers);
    setBenchmarks(cat.benchmarks);
    setPrices(pr.prices);
    setEnquiries(enq.enquiries);
    setRequirements(reqs.requirements);
  };

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      loadData();
    }
  }, [authLoading, user]);

  if (!authLoading && (!user || user.role !== 'admin')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="glass-panel rounded-2xl p-10">
          <ShieldCheck className="mx-auto h-10 w-10 text-cyan-400" />
          <h1 className="mt-3 text-2xl font-bold text-white">Administrator Access Required</h1>
          <p className="mt-2 text-sm text-slate-400">
            Please sign in with an administrator account (or click Demo Admin on the Sign In page).
          </p>
          <Link to="/login" className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const addProcessor = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/processors', { method: 'POST', body: JSON.stringify(newProc) });
    setFeedback(`Added processor ${newProc.model}`);
    setNewProc({ ...newProc, model: '' });
    loadData();
  };

  const deleteProcessor = async (id: number) => {
    await apiFetch(`/api/admin/processors/${id}`, { method: 'DELETE' });
    setFeedback('Processor deleted.');
    loadData();
  };

  const addGpu = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/gpus', { method: 'POST', body: JSON.stringify(newGpu) });
    setFeedback(`Added GPU ${newGpu.model}`);
    setNewGpu({ ...newGpu, model: '' });
    loadData();
  };

  const deleteGpu = async (id: number) => {
    await apiFetch(`/api/admin/gpus/${id}`, { method: 'DELETE' });
    setFeedback('GPU deleted.');
    loadData();
  };

  const addServer = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/servers', { method: 'POST', body: JSON.stringify(newServer) });
    setFeedback(`Added server ${newServer.model}`);
    setNewServer({ ...newServer, model: '' });
    loadData();
  };

  const deleteServer = async (id: number) => {
    await apiFetch(`/api/admin/servers/${id}`, { method: 'DELETE' });
    setFeedback('Server deleted.');
    loadData();
  };

  const updatePrice = async (id: number, unit_price: number) => {
    await apiFetch(`/api/admin/prices/${id}`, { method: 'PUT', body: JSON.stringify({ unit_price }) });
    setFeedback(`Updated price record #${id}`);
    loadData();
  };

  const updateEnquiryStatus = async (id: number, status: string, admin_notes: string) => {
    await apiFetch(`/api/admin/enquiries/${id}`, { method: 'PUT', body: JSON.stringify({ status, admin_notes }) });
    setFeedback(`Updated enquiry #${id}`);
    loadData();
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'analytics', label: 'Analytics', icon: Award },
    { id: 'processors', label: 'Processors', icon: Cpu },
    { id: 'gpus', label: 'GPUs', icon: Zap },
    { id: 'servers', label: 'Servers', icon: Server },
    { id: 'prices', label: 'Prices & Suppliers', icon: DollarSign },
    { id: 'benchmarks', label: 'Benchmarks', icon: Award },
    { id: 'requirements', label: 'Requirements', icon: FileText },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Enterprise Catalogue &amp; Operations</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Admin Management Console</h1>
        </div>
        {feedback && (
          <span className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-300">
            {feedback}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id ? 'bg-blue-600 text-white' : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              ['Customer Requirements', analytics.summary.totalRequirements],
              ['AI Recommendations', analytics.summary.totalRecommendations],
              ['Catalog CPUs / GPUs', `${analytics.summary.totalProcessors} / ${analytics.summary.totalGpus}`],
              ['Avg Project Budget', `$${Number(analytics.summary.avgProjectBudgetUsd).toLocaleString()}`],
            ].map(([k, v]) => (
              <div key={String(k)} className="glass-panel rounded-2xl p-5">
                <p className="text-xs text-slate-400">{k}</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-white">{v}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">Customer Workload Demand</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.workloadDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                    <Bar dataKey="count" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">Project Budgets (USD)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.projectBudgets}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="project" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                    <Bar dataKey="budgetUsd" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'processors' && (
        <div className="space-y-6">
          <form onSubmit={addProcessor} className="glass-panel rounded-2xl p-5 grid gap-3 sm:grid-cols-4 text-xs">
            <h3 className="sm:col-span-4 text-sm font-bold text-white flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-cyan-400" /> Add Verified Processor
            </h3>
            <input required placeholder="Vendor (Intel/AMD)" value={newProc.vendor} onChange={(e) => setNewProc({ ...newProc, vendor: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input required placeholder="Model (e.g. AMD EPYC 9655)" value={newProc.model} onChange={(e) => setNewProc({ ...newProc, model: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input type="number" placeholder="Cores" value={newProc.cores} onChange={(e) => setNewProc({ ...newProc, cores: Number(e.target.value), threads: Number(e.target.value) * 2 })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input type="number" placeholder="Price USD" value={newProc.unit_price} onChange={(e) => setNewProc({ ...newProc, unit_price: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <button type="submit" className="sm:col-span-4 rounded-xl bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-500">
              Save Processor to Catalogue
            </button>
          </form>

          <div className="glass-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
                <tr>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3">Cores/Threads</th>
                  <th className="px-4 py-3">TDP</th>
                  <th className="px-4 py-3">Price (USD)</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {processors.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold text-white">{p.model}</td>
                    <td className="px-4 py-3 font-mono">{p.cores}C/{p.threads}T</td>
                    <td className="px-4 py-3 font-mono">{p.tdp_watts}W</td>
                    <td className="px-4 py-3 font-mono">${Number(p.unit_price || 0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteProcessor(p.id)} className="text-rose-400 hover:text-rose-300">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'gpus' && (
        <div className="space-y-6">
          <form onSubmit={addGpu} className="glass-panel rounded-2xl p-5 grid gap-3 sm:grid-cols-4 text-xs">
            <h3 className="sm:col-span-4 text-sm font-bold text-white flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-cyan-400" /> Add Verified GPU Accelerator
            </h3>
            <input required placeholder="Vendor" value={newGpu.vendor} onChange={(e) => setNewGpu({ ...newGpu, vendor: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input required placeholder="Model" value={newGpu.model} onChange={(e) => setNewGpu({ ...newGpu, model: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input type="number" placeholder="VRAM GB" value={newGpu.memory_gb} onChange={(e) => setNewGpu({ ...newGpu, memory_gb: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input type="number" placeholder="Price USD" value={newGpu.unit_price} onChange={(e) => setNewGpu({ ...newGpu, unit_price: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <button type="submit" className="sm:col-span-4 rounded-xl bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-500">
              Save GPU to Catalogue
            </button>
          </form>

          <div className="glass-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
                <tr>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3">VRAM</th>
                  <th className="px-4 py-3">FP8 TFLOPS</th>
                  <th className="px-4 py-3">Price (USD)</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {gpus.map((g) => (
                  <tr key={g.id}>
                    <td className="px-4 py-3 font-bold text-white">{g.model}</td>
                    <td className="px-4 py-3 font-mono">{g.memory_gb} GB {g.memory_type}</td>
                    <td className="px-4 py-3 font-mono">{g.fp8_tflops}</td>
                    <td className="px-4 py-3 font-mono">${Number(g.unit_price || 0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteGpu(g.id)} className="text-rose-400 hover:text-rose-300">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'servers' && (
        <div className="space-y-6">
          <form onSubmit={addServer} className="glass-panel rounded-2xl p-5 grid gap-3 sm:grid-cols-4 text-xs">
            <h3 className="sm:col-span-4 text-sm font-bold text-white">Add Server Configuration</h3>
            <input required placeholder="Vendor" value={newServer.vendor} onChange={(e) => setNewServer({ ...newServer, vendor: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input required placeholder="Server Model" value={newServer.model} onChange={(e) => setNewServer({ ...newServer, model: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input type="number" placeholder="Max GPUs" value={newServer.max_gpus} onChange={(e) => setNewServer({ ...newServer, max_gpus: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <input type="number" placeholder="Chassis USD" value={newServer.base_chassis_usd} onChange={(e) => setNewServer({ ...newServer, base_chassis_usd: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
            <button type="submit" className="sm:col-span-4 rounded-xl bg-blue-600 px-4 py-2 font-bold text-white">
              Add Server Chassis
            </button>
          </form>

          <div className="glass-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
                <tr>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3">Form Factor</th>
                  <th className="px-4 py-3">Max GPUs</th>
                  <th className="px-4 py-3">Base Price</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {servers.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-bold text-white">{s.model}</td>
                    <td className="px-4 py-3">{s.form_factor} ({s.rack_units}U)</td>
                    <td className="px-4 py-3 font-mono">{s.max_gpus}x {s.supported_gpu_form_factor}</td>
                    <td className="px-4 py-3 font-mono">${Number(s.base_chassis_usd).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteServer(s.id)} className="text-rose-400">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'prices' && (
        <div className="glass-panel overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
              <tr>
                <th className="px-4 py-3">Type / ID</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Price Type</th>
                <th className="px-4 py-3">Unit Price (USD)</th>
                <th className="px-4 py-3">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {prices.map((pr) => (
                <tr key={pr.id}>
                  <td className="px-4 py-3 font-mono uppercase text-cyan-300">{pr.hardware_type} #{pr.hardware_id}</td>
                  <td className="px-4 py-3 text-white">{pr.supplier_name}</td>
                  <td className="px-4 py-3">{pr.price_type}</td>
                  <td className="px-4 py-3 font-mono">${Number(pr.unit_price).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => {
                        const val = window.prompt('Enter updated USD price:', String(pr.unit_price));
                        if (val) updatePrice(pr.id, Number(val));
                      }}
                      className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-cyan-300 hover:border-cyan-400"
                    >
                      Edit Price
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'benchmarks' && (
        <div className="glass-panel overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
              <tr>
                <th className="px-4 py-3">Suite</th>
                <th className="px-4 py-3">Workload</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {benchmarks.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-bold text-cyan-300">{b.suite_name}</td>
                  <td className="px-4 py-3 text-white">{b.workload_name}</td>
                  <td className="px-4 py-3 font-mono">{b.metric_value} {b.metric_unit}</td>
                  <td className="px-4 py-3 text-slate-400">{b.source_name} ({b.verified_date})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'requirements' && (
        <div className="glass-panel overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Primary Workload</th>
                <th className="px-4 py-3">Initial Budget</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {requirements.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-bold text-white">{r.project_name}</td>
                  <td className="px-4 py-3">{r.company_name}</td>
                  <td className="px-4 py-3 text-cyan-300">{r.workloads?.primary}</td>
                  <td className="px-4 py-3 font-mono">${Number(r.budget_reqs?.initialBudgetUsd || 0).toLocaleString()}</td>
                  <td className="px-4 py-3 uppercase">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'enquiries' && (
        <div className="space-y-3">
          {enquiries.map((e) => (
            <div key={e.id} className="glass-panel rounded-2xl p-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center text-xs">
              <div>
                <p className="font-bold text-white">
                  {e.company_name} — {e.customer_name} ({e.customer_email})
                </p>
                <p className="mt-1 text-slate-300">{e.message}</p>
                <p className="mt-1 text-cyan-300">Preferred Tier: {e.preferred_tier} • Status: {e.status}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateEnquiryStatus(e.id, 'scheduled', 'Architect consultation call scheduled.')}
                  className="rounded-lg bg-emerald-600/25 border border-emerald-500/40 px-3 py-1.5 font-semibold text-emerald-200"
                >
                  Mark Scheduled
                </button>
                <button
                  onClick={() => updateEnquiryStatus(e.id, 'closed', 'Proposal finalized.')}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-300"
                >
                  Close
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
