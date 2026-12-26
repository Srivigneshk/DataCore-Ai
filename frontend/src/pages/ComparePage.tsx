import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Cpu, Zap, Award } from 'lucide-react';
import { apiFetch } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import type { BenchmarkRecord, Gpu, Processor } from '../types';

export const ComparePage: React.FC = () => {
  const [processors, setProcessors] = useState<Processor[]>([]);
  const [gpus, setGpus] = useState<Gpu[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarkRecord[]>([]);
  const [selectedCpuIds, setSelectedCpuIds] = useState<number[]>([]);
  const [selectedGpuIds, setSelectedGpuIds] = useState<number[]>([]);
  const [tab, setTab] = useState<'gpus' | 'cpus' | 'benchmarks'>('gpus');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ processors: Processor[]; gpus: Gpu[] }>('/api/hardware/compare'),
      apiFetch<{ benchmarks: BenchmarkRecord[] }>('/api/hardware/catalog'),
    ])
      .then(([cmp, cat]) => {
        setProcessors(cmp.processors);
        setGpus(cmp.gpus);
        setBenchmarks(cat.benchmarks);
        setSelectedCpuIds(cmp.processors.slice(0, 5).map((p) => p.id));
        setSelectedGpuIds(cmp.gpus.slice(0, 5).map((g) => g.id));
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleCpus = processors.filter((p) => selectedCpuIds.includes(p.id));
  const visibleGpus = gpus.filter((g) => selectedGpuIds.includes(g.id));

  const toggleCpu = (id: number) => {
    setSelectedCpuIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const toggleGpu = (id: number) => {
    setSelectedGpuIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-20 text-center text-slate-400">Loading verified silicon specs...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Hardware Comparison Dashboard</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Verified Silicon &amp; Accelerator Matrix</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <DataBadge kind="verified_spec" date="2026-12-22" />
          <DataBadge kind="published_benchmark" />
          <DataBadge kind="market_estimate" />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => setTab('gpus')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'gpus' ? 'bg-blue-600 text-white' : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Zap className="h-4 w-4" /> GPUs &amp; AI Accelerators ({gpus.length})
        </button>
        <button
          onClick={() => setTab('cpus')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'cpus' ? 'bg-blue-600 text-white' : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Cpu className="h-4 w-4" /> Server Processors ({processors.length})
        </button>
        <button
          onClick={() => setTab('benchmarks')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'benchmarks' ? 'bg-blue-600 text-white' : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Award className="h-4 w-4" /> Published Benchmarks ({benchmarks.length})
        </button>
      </div>

      {tab === 'gpus' && (
        <div className="space-y-8">
          {/* Selector Chips */}
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Select GPUs to Compare Side-by-Side
            </p>
            <div className="flex flex-wrap gap-2">
              {gpus.map((g) => {
                const active = selectedGpuIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    onClick={() => toggleGpu(g.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {g.model}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">FP8 Dense Compute (TFLOPS) vs TDP (Watts)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visibleGpus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="model" tick={{ fill: '#94A3B8', fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={55} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                    <Legend />
                    <Bar dataKey="fp8_tflops" name="FP8 TFLOPS" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="tdp_watts" name="TDP (W)" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">Memory Capacity (GB) &amp; FP8 Perf-per-Watt</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visibleGpus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="model" tick={{ fill: '#94A3B8', fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={55} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                    <Legend />
                    <Bar dataKey="memory_gb" name="VRAM (GB)" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="fp8PerWatt" name="FP8 TFLOPS / Watt" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed GPU Table */}
          <div className="glass-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Accelerator</th>
                  <th className="px-4 py-3.5">Memory</th>
                  <th className="px-4 py-3.5">Bandwidth</th>
                  <th className="px-4 py-3.5">FP8 / FP4 TFLOPS</th>
                  <th className="px-4 py-3.5">TDP</th>
                  <th className="px-4 py-3.5">FP8 / Watt</th>
                  <th className="px-4 py-3.5">Est. Price (USD)</th>
                  <th className="px-4 py-3.5">Est. $/PFLOPS FP8</th>
                  <th className="px-4 py-3.5">Source &amp; Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {visibleGpus.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-900/50">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-white">{g.model}</p>
                      <p className="text-[11px] text-slate-400">{g.architecture} • {g.form_factor}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono">{g.memory_gb} GB {g.memory_type}</td>
                    <td className="px-4 py-3.5 font-mono text-cyan-300">{g.memory_bandwidth_tbps} TB/s</td>
                    <td className="px-4 py-3.5 font-mono">
                      {g.fp8_tflops} / {g.fp4_tflops > 0 ? g.fp4_tflops : 'N/A'}
                    </td>
                    <td className="px-4 py-3.5 font-mono">{g.tdp_watts}W</td>
                    <td className="px-4 py-3.5 font-mono text-emerald-300">{g.fp8PerWatt}</td>
                    <td className="px-4 py-3.5 font-mono">${Number(g.unit_price || 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5 font-mono text-amber-300">
                      {g.estimatedCostPerPflopsFp8Usd ? `$${g.estimatedCostPerPflopsFp8Usd.toLocaleString()}` : 'N/A'}
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-400">
                      {g.source_name}<br />Verified {g.verified_date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'cpus' && (
        <div className="space-y-8">
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Select Processors to Compare Side-by-Side
            </p>
            <div className="flex flex-wrap gap-2">
              {processors.map((p) => {
                const active = selectedCpuIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleCpu(p.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {p.model}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">Core Count vs TDP (Watts)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visibleCpus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="model" tick={{ fill: '#94A3B8', fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={55} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                    <Legend />
                    <Bar dataKey="cores" name="Cores" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="tdp_watts" name="TDP (W)" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white mb-4">L3 Cache (MB) &amp; PCIe 5.0 Lanes</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visibleCpus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="model" tick={{ fill: '#94A3B8', fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={55} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                    <Legend />
                    <Bar dataKey="l3_cache_mb" name="L3 Cache (MB)" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pcie_lanes" name="PCIe 5.0 Lanes" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="glass-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Processor</th>
                  <th className="px-4 py-3.5">Cores / Threads</th>
                  <th className="px-4 py-3.5">Base / Boost</th>
                  <th className="px-4 py-3.5">L3 Cache</th>
                  <th className="px-4 py-3.5">Memory Support</th>
                  <th className="px-4 py-3.5">PCIe</th>
                  <th className="px-4 py-3.5">TDP</th>
                  <th className="px-4 py-3.5">Perf / Watt</th>
                  <th className="px-4 py-3.5">Price (USD)</th>
                  <th className="px-4 py-3.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {visibleCpus.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/50">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-white">{p.model}</p>
                      <p className="text-[11px] text-slate-400">{p.family} • {p.socket}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono">{p.cores}C / {p.threads}T</td>
                    <td className="px-4 py-3.5 font-mono">{p.base_clock_ghz} / {p.boost_clock_ghz} GHz</td>
                    <td className="px-4 py-3.5 font-mono">{p.l3_cache_mb} MB</td>
                    <td className="px-4 py-3.5">{p.memory_channels}-ch {p.memory_type} ({p.max_memory_speed_mts} MT/s)</td>
                    <td className="px-4 py-3.5 font-mono">{p.pcie_gen} x{p.pcie_lanes}</td>
                    <td className="px-4 py-3.5 font-mono">{p.tdp_watts}W</td>
                    <td className="px-4 py-3.5 font-mono text-emerald-300">{p.perfPerWatt}</td>
                    <td className="px-4 py-3.5 font-mono">${Number(p.unit_price || 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-400">
                      {p.source_name}<br />{p.verified_date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'benchmarks' && (
        <div className="glass-panel overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-300 uppercase">
              <tr>
                <th className="px-4 py-3.5">Benchmark Suite</th>
                <th className="px-4 py-3.5">Workload</th>
                <th className="px-4 py-3.5">System Configuration</th>
                <th className="px-4 py-3.5">Metric</th>
                <th className="px-4 py-3.5">Result</th>
                <th className="px-4 py-3.5">Source &amp; Verified Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-200">
              {benchmarks.map((b) => (
                <tr key={b.id} className="hover:bg-slate-900/50">
                  <td className="px-4 py-3.5 font-bold text-cyan-300">{b.suite_name}</td>
                  <td className="px-4 py-3.5 text-white">{b.workload_name}</td>
                  <td className="px-4 py-3.5 text-slate-300">{b.system_config}</td>
                  <td className="px-4 py-3.5 text-slate-400">{b.metric_name}</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-emerald-300">
                    {b.metric_value} {b.metric_unit}
                  </td>
                  <td className="px-4 py-3.5 text-slate-400">
                    {b.source_name} • {b.verified_date}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
