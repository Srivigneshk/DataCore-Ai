import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Calculator, Zap, Server, Info } from 'lucide-react';
import { apiFetch, formatCurrency } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import type { CostBreakdown, Gpu, Processor, RecommendedOption, ServerPlatform } from '../types';

export const CalculatorPage: React.FC = () => {
  const location = useLocation();
  const passedOption = (location.state as { option?: RecommendedOption } | null)?.option;

  const [processors, setProcessors] = useState<Processor[]>([]);
  const [gpus, setGpus] = useState<Gpu[]>([]);
  const [servers, setServers] = useState<ServerPlatform[]>([]);
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [result, setResult] = useState<CostBreakdown | null>(null);

  const [inputs, setInputs] = useState({
    serverCount: passedOption?.serverCount ?? 2,
    cpusPerServer: 2,
    cpuUnitPriceUsd: passedOption?.processor.unitPriceUsd ?? 3694,
    cpuTdpWatts: passedOption?.processor.tdpWatts ?? 280,
    gpusPerServer: passedOption?.gpu ? Math.max(1, Math.round(passedOption.gpu.quantityTotal / passedOption.serverCount)) : 4,
    gpuUnitPriceUsd: passedOption?.gpu?.unitPriceUsd ?? 8500,
    gpuTdpWatts: passedOption?.gpu?.tdpWatts ?? 600,
    ramModulesPerServer: 16,
    ramUnitPriceUsd: 295,
    ramCapacityPerModuleGb: 64,
    nvmePerServer: 4,
    nvmeUnitPriceUsd: 1180,
    nvmeCapacityPerDriveTb: 7.68,
    hddPerServer: 4,
    hddUnitPriceUsd: 485,
    hddCapacityPerDriveTb: 24,
    serverChassisPriceUsd: passedOption?.server.basePriceUsd ?? 8400,
    rackUnitsPerServer: passedOption?.server.rackUnits ?? 4,
    nicPerServer: 2,
    nicUnitPriceUsd: 1650,
    switchCount: 1,
    switchUnitPriceUsd: 22400,
    coolingUnitCount: 1,
    coolingUnitPriceUsd: 9800,
    coolingPowerWatts: 1200,
    psuCount: 4,
    psuUnitPriceUsd: 950,
    electricityRateUsdPerKwh: 0.12,
    pue: 1.32,
    expansionGrowthPct: 0.35,
  });

  useEffect(() => {
    apiFetch<{ processors: Processor[]; gpus: Gpu[]; servers: ServerPlatform[] }>('/api/hardware/catalog').then((res) => {
      setProcessors(res.processors);
      setGpus(res.gpus);
      setServers(res.servers);
    });
  }, []);

  useEffect(() => {
    apiFetch<{ calculation: CostBreakdown }>('/api/calculator/estimate', {
      method: 'POST',
      body: JSON.stringify(inputs),
    })
      .then((res) => setResult(res.calculation))
      .catch(() => {});
  }, [inputs]);

  const selectCpu = (id: number) => {
    const p = processors.find((x) => x.id === id);
    if (!p) return;
    setInputs((prev) => ({
      ...prev,
      cpuUnitPriceUsd: Number(p.unit_price ?? 3500),
      cpuTdpWatts: p.tdp_watts,
    }));
  };

  const selectGpu = (id: number) => {
    if (id === 0) {
      setInputs((prev) => ({ ...prev, gpusPerServer: 0, gpuUnitPriceUsd: 0, gpuTdpWatts: 0 }));
      return;
    }
    const g = gpus.find((x) => x.id === id);
    if (!g) return;
    setInputs((prev) => ({
      ...prev,
      gpusPerServer: Math.max(1, prev.gpusPerServer),
      gpuUnitPriceUsd: Number(g.unit_price ?? 8500),
      gpuTdpWatts: g.tdp_watts,
    }));
  };

  const selectServer = (id: number) => {
    const s = servers.find((x) => x.id === id);
    if (!s) return;
    setInputs((prev) => ({
      ...prev,
      serverChassisPriceUsd: Number(s.base_chassis_usd),
      rackUnitsPerServer: s.rack_units,
      cpusPerServer: s.max_cpus,
    }));
  };

  const chartData = result
    ? [
        { name: 'GPUs', value: result.componentTotalsUsd.gpus },
        { name: 'CPUs', value: result.componentTotalsUsd.cpus },
        { name: 'Chassis', value: result.componentTotalsUsd.serversChassis },
        { name: 'RAM', value: result.componentTotalsUsd.ram },
        { name: 'Storage', value: result.componentTotalsUsd.nvmeStorage + result.componentTotalsUsd.hddStorage },
        { name: 'Network', value: result.componentTotalsUsd.networking },
        { name: 'Power/Cool', value: result.componentTotalsUsd.cooling + result.componentTotalsUsd.powerInfrastructure },
        { name: 'Install', value: result.componentTotalsUsd.installation },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Transparent TCO Modeling</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Infrastructure Cost &amp; Power Calculator</h1>
        </div>
        <div className="flex items-center gap-3">
          <DataBadge kind="market_estimate" />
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
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Calculator className="h-5 w-5 text-cyan-400" /> Hardware Quantities &amp; Silicon
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Preset Processor</label>
              <select
                onChange={(e) => selectCpu(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="">-- Choose verified CPU --</option>
                {processors.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.model} (${Number(p.unit_price || 0).toLocaleString()} • {p.tdp_watts}W)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Preset GPU Accelerator</label>
              <select
                onChange={(e) => selectGpu(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="">-- Choose verified GPU --</option>
                <option value="0">None (CPU-Only Servers)</option>
                {gpus.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.model} (${Number(g.unit_price || 0).toLocaleString()} • {g.tdp_watts}W)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Preset Server Chassis</label>
              <select
                onChange={(e) => selectServer(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="">-- Choose validated server --</option>
                {servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.model} (${Number(s.base_chassis_usd).toLocaleString()} • {s.rack_units}U)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { key: 'serverCount', label: 'Servers (Nodes)' },
                { key: 'cpusPerServer', label: 'CPUs / Server' },
                { key: 'gpusPerServer', label: 'GPUs / Server' },
                { key: 'ramModulesPerServer', label: 'RAM DIMMs / Server' },
                { key: 'nvmePerServer', label: 'NVMe SSDs / Server' },
                { key: 'hddPerServer', label: 'Enterprise HDDs / Server' },
                { key: 'nicPerServer', label: 'High-Speed NICs / Server' },
                { key: 'switchCount', label: 'ToR / Leaf Switches' },
                { key: 'coolingUnitCount', label: 'Cooling CDUs / InRow' },
                { key: 'psuCount', label: 'Redundant PSUs / PDUs' },
                { key: 'electricityRateUsdPerKwh', label: 'Power Rate ($/kWh)', step: '0.01' },
                { key: 'pue', label: 'Facility PUE', step: '0.05' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] text-slate-400 mb-1">{field.label}</label>
                  <input
                    type="number"
                    step={field.step || '1'}
                    value={(inputs as any)[field.key]}
                    onChange={(e) => setInputs({ ...inputs, [field.key]: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-white"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Outputs */}
        <div className="lg:col-span-7 space-y-6">
          {result && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Total Initial Investment</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                    {formatCurrency(result.componentTotalsUsd.totalInitialInvestment, currency, result.currencyRateInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-cyan-400">Incl. 6% rack &amp; cabling install</p>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Monthly Operating Cost</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-cyan-300">
                    {formatCurrency(result.operatingAndUnitMetrics.estimatedMonthlyOperatingUsd, currency, result.currencyRateInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Elec: {formatCurrency(result.powerAndCooling.estimatedMonthlyElectricityUsd, currency, result.currencyRateInr)}/mo
                  </p>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Cost / Server &amp; Rack</p>
                  <p className="mt-1 font-mono text-lg font-bold text-white">
                    {formatCurrency(result.operatingAndUnitMetrics.costPerServerUsd, currency, result.currencyRateInr)} / srv
                  </p>
                  <p className="mt-1 font-mono text-xs text-emerald-300">
                    {formatCurrency(result.operatingAndUnitMetrics.costPerRackUsd, currency, result.currencyRateInr)} / rack ({result.operatingAndUnitMetrics.estimatedRacksRequired} rack)
                  </p>
                </div>
              </div>

              {/* Chart */}
              <div className="glass-panel rounded-2xl p-6">
                <h3 className="text-sm font-bold text-white mb-4">Capital Cost Breakdown by Subsystem (USD)</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0A1124', borderColor: '#334155', color: '#F8FAFC' }} />
                      <Bar dataKey="value" name="Cost (USD)" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Itemized Table & Formulas */}
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Server className="h-4 w-4 text-cyan-400" /> Transparent Itemized Breakdown
                  </h3>
                  <span className="font-mono text-xs text-amber-300 flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5" /> {result.powerAndCooling.totalFacilityKw} kW Facility ({result.powerAndCooling.monthlyKwh.toLocaleString()} kWh/mo)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  {[
                    ['CPUs', result.componentTotalsUsd.cpus],
                    ['GPUs', result.componentTotalsUsd.gpus],
                    ['RAM Modules', result.componentTotalsUsd.ram],
                    ['NVMe SSDs', result.componentTotalsUsd.nvmeStorage],
                    ['Enterprise HDDs', result.componentTotalsUsd.hddStorage],
                    ['Server Chassis', result.componentTotalsUsd.serversChassis],
                    ['NICs & Switches', result.componentTotalsUsd.networking],
                    ['Cooling Units', result.componentTotalsUsd.cooling],
                    ['Power Infra', result.componentTotalsUsd.powerInfrastructure],
                    ['Installation (6%)', result.componentTotalsUsd.installation],
                    ['Maint. / Month', result.operatingAndUnitMetrics.monthlyMaintenanceUsd],
                    ['+35% Expansion Est.', result.operatingAndUnitMetrics.futureExpansionEstimateUsd],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                      <p className="text-slate-400">{lbl}</p>
                      <p className="mt-1 font-mono font-bold text-white">
                        {formatCurrency(Number(val), currency, result.currencyRateInr)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-[11px] text-slate-400 space-y-1">
                  <p className="font-semibold text-cyan-300 flex items-center gap-1.5 mb-1">
                    <Info className="h-3.5 w-3.5" /> Calculation Formulas
                  </p>
                  {Object.entries(result.formulas).map(([k, v]) => (
                    <p key={k} className="font-mono">
                      <span className="text-slate-200">{k}:</span> {v}
                    </p>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
