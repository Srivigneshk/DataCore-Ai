import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Server,
  Zap,
  ShieldCheck,
  BarChart3,
  Bot,
  Calculator,
  Layers,
  Database,
  Cloud,
  Film,
  Activity,
  Globe,
  Building2,
  Brain,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { ArchitectureVisual } from '../components/ArchitectureVisual';

const WORKLOADS = [
  { name: 'Artificial Intelligence & ML', desc: 'LLM pretraining, LoRA fine-tuning, and low-latency inference clusters.', icon: Brain },
  { name: 'Cloud Computing', desc: 'Multi-tenant Kubernetes & OpenStack compute pods with dense vCPU cores.', icon: Cloud },
  { name: 'Virtualization', desc: 'High-memory consolidation nodes for VMware, Proxmox, and VDI fleets.', icon: Layers },
  { name: 'Database Management', desc: 'High-frequency OLTP/OLAP clusters with PCIe 5.0 NVMe IOPS.', icon: Database },
  { name: 'High-Performance Computing', desc: 'FP64 scientific simulation, CFD, and MPI InfiniBand topologies.', icon: Activity },
  { name: 'Video Rendering', desc: 'GPU-accelerated 3D rendering, VFX farms, and 4K/8K transcoding.', icon: Film },
  { name: 'Big Data Analytics', desc: 'Spark, Trino, and petabyte-scale data lakehouse compute nodes.', icon: BarChart3 },
  { name: 'Web Hosting', desc: 'Power-efficient edge and origin clusters optimized for cost/watt.', icon: Globe },
  { name: 'Enterprise Applications', desc: 'Mission-critical SAP, ERP, and financial core systems at 99.999% SLA.', icon: Building2 },
];

const FEATURED_SILICON = [
  {
    vendor: 'Intel Xeon 6 6980P',
    tag: '128 P-Cores • 504MB L3',
    detail: 'DDR5-6400 & MRDIMM-8800 (12-ch), 96x PCIe 5.0 lanes, 500W TDP.',
    badge: 'Intel ARK Verified',
  },
  {
    vendor: 'AMD EPYC 9755 / 9965',
    tag: 'Up to 192 Cores • SP5',
    detail: 'Zen 5 / Zen 5c Turin architecture, 128x PCIe 5.0 lanes, up to 512MB L3 cache.',
    badge: 'AMD Official Verified',
  },
  {
    vendor: 'NVIDIA Grace Superchip',
    tag: '144 Neoverse V2 Cores',
    detail: 'On-module ECC LPDDR5X (1 TB/s bandwidth), 900 GB/s NVLink-C2C, 500W module.',
    badge: 'NVIDIA Datasheet',
  },
  {
    vendor: 'NVIDIA B200 & H200 SXM',
    tag: 'Up to 192GB HBM3e • 8 TB/s',
    detail: '4,500 TFLOPS FP8 & 9,000 TFLOPS FP4 (B200) with NVLink 5 at 1.8 TB/s.',
    badge: 'MLPerf v5.0 / v5.1',
  },
  {
    vendor: 'RTX PRO 6000 Blackwell',
    tag: '96GB GDDR7 ECC • PCIe 5.0',
    detail: '2 PFLOPS FP8 / 4 PFLOPS FP4 in standard 400-600W air-cooled 4U servers.',
    badge: 'Enterprise PCIe',
  },
  {
    vendor: 'AMD Instinct MI325X / MI300X',
    tag: 'Up to 256GB HBM3E • 6 TB/s',
    detail: 'CDNA 3 OAM accelerators delivering 2,615 TFLOPS FP8 and 163.4 TFLOPS FP64 matrix.',
    badge: 'CDNA 3 Official',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Chat Your Requirements',
    desc: 'Describe your workloads, budget (USD or ₹), cooling, and growth goals in plain English to our AI Architect.',
  },
  {
    num: '02',
    title: 'AI Extracts & Clarifies',
    desc: 'Our conversational analyzer detects missing constraints and verifies PCIe lanes, PSU, and thermal compatibility.',
  },
  {
    num: '03',
    title: 'AI Decides the Best Fit',
    desc: 'We score Budget, Balanced, and High-Performance tiers and recommend the #1 optimal architecture with clear reasoning.',
  },
  {
    num: '04',
    title: 'Model TCO & Export PDF',
    desc: 'Adjust component quantities in USD or INR (₹), inspect verified specs, and export an executive PDF proposal.',
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [heroPrompt, setHeroPrompt] = useState('');

  const handleQuickChat = (e: React.FormEvent) => {
    e.preventDefault();
    const prompt =
      heroPrompt.trim() ||
      'I need a data center for AI model training with a budget of ₹50 lakh. I want high GPU performance and room for future expansion.';
    navigate('/consultant', { state: { initialPrompt: prompt } });
  };

  return (
    <div className="bg-circuit-grid">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300">
                <Zap className="h-3.5 w-3.5" />
                Conversational AI Data Center Architect
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                Build Smarter Data Centers with <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">AI.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
                Chat your workload, budget, and scalability requirements—our AI analyzes your constraints and decides
                the #1 best processor, GPU, server, and cooling architecture from verified silicon datasheets.
              </p>

              {/* Hero Quick-Start Chatbot Input */}
              <form onSubmit={handleQuickChat} className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <input
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder="e.g. AI training cluster for ₹50 lakh with future expansion..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/30 hover:brightness-110 transition"
                >
                  <Send className="h-4 w-4" />
                  Analyze in AI Chat
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  to="/consultant"
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-sm font-bold text-cyan-200 hover:bg-cyan-500/20 transition"
                >
                  Start Your Infrastructure Analysis
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-100 hover:border-cyan-500/60 hover:text-cyan-300 transition"
                >
                  Explore Hardware
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-6">
                <div>
                  <p className="font-mono text-2xl font-bold text-white">16+</p>
                  <p className="text-xs text-slate-400">Verified CPUs &amp; GPUs</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-cyan-400">AI Verdict</p>
                  <p className="text-xs text-slate-400">Automated Best-Fit Pick</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-white">100%</p>
                  <p className="text-xs text-slate-400">Cited Spec Transparency</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ArchitectureVisual />
            </div>
          </div>
        </div>
      </section>

      {/* Platform Capabilities */}
      <section className="border-y border-slate-800/70 bg-[#060B18]/85 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Platform Capabilities</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Engineered for CTOs, Cloud Architects &amp; Procurement Teams
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Bot,
                title: 'AI Requirement Chatbot',
                desc: 'Multi-turn chat extracts workloads, USD/INR budget, cooling, and growth goals, then decides the #1 best configuration.',
              },
              {
                icon: Cpu,
                title: 'Automated Best-Fit Scoring',
                desc: 'Evaluates Intel Xeon, AMD EPYC, Grace, Hopper, Blackwell, and Instinct against thermal & budget constraints.',
              },
              {
                icon: BarChart3,
                title: 'Hardware Comparison Lab',
                desc: 'Interactive Recharts benchmarking for FP8 TFLOPS, perf-per-watt, HBM bandwidth, and estimated cost per workload.',
              },
              {
                icon: Calculator,
                title: 'Transparent Cost & Power',
                desc: 'Full CAPEX + OPEX modeling in USD ($) and INR (₹) covering CPUs, GPUs, NVMe, 400GbE switches, cooling & PUE.',
              },
            ].map((cap) => (
              <div key={cap.title} className="glass-panel rounded-2xl p-6 hover:border-cyan-500/40 transition">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-cyan-400 border border-blue-500/30">
                  <cap.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{cap.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{cap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Workloads */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Workload Profiles</p>
              <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Supported Enterprise Workloads</h2>
            </div>
            <Link to="/consultant" className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1">
              Ask AI Architect about your workload <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WORKLOADS.map((w) => (
              <div key={w.name} className="glass-panel rounded-xl p-5 flex items-start gap-4 hover:border-blue-500/40 transition">
                <div className="rounded-lg bg-slate-900 p-2.5 text-blue-400 border border-slate-800">
                  <w.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{w.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Silicon */}
      <section className="border-y border-slate-800/70 bg-[#060B18]/85 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Verified Hardware Catalogue</p>
              <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Featured Processor &amp; GPU Technologies</h2>
            </div>
            <Link to="/compare" className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1">
              Open interactive comparison dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURED_SILICON.map((chip) => (
              <div key={chip.vendor} className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {chip.badge}
                    </span>
                    <Server className="h-4 w-4 text-slate-500" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{chip.vendor}</h3>
                  <p className="mt-1 font-mono text-xs font-semibold text-cyan-400">{chip.tag}</p>
                  <p className="mt-3 text-sm text-slate-400 leading-relaxed">{chip.detail}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-800/80 text-xs text-slate-500">
                  Verified 2026-12-22 • Available in Comparison &amp; AI Chatbot
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Methodology</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">How the AI Decision Process Works</h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.num} className="glass-panel rounded-2xl p-6 relative">
                <span className="font-mono text-3xl font-extrabold text-blue-500/30">{s.num}</span>
                <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Success & Insights */}
      <section className="border-t border-slate-800/70 bg-[#060B18]/85 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Infrastructure Insights</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Real-World Architecture Outcomes</h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {[
              {
                org: 'FinTech AI Research Pod (Mumbai)',
                metric: '38% CAPEX Saved',
                quote:
                  'Switched from over-provisioned SXM nodes to 4U PCIe RTX PRO 6000 Blackwell servers for LoRA fine-tuning under ₹50L initial budget.',
              },
              {
                org: 'Global SaaS Cloud Platform',
                metric: '2.4x Core Density',
                quote:
                  'Replaced legacy dual-socket fleets with AMD EPYC 9965 (192 cores) & Xeon 6 6780E pods, cutting rack footprint and cooling PUE.',
              },
              {
                org: 'Genomics & LLM Consortium',
                metric: '1.8 TB/s Fabric',
                quote:
                  'Evaluated H200 SXM vs MI325X HBM3E bandwidth trade-offs side by side with verified MLPerf v5.0 training benchmarks.',
              },
            ].map((item) => (
              <div key={item.org} className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">{item.org}</span>
                  <span className="rounded-full bg-cyan-500/15 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
                    {item.metric}
                  </span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">“{item.quote}”</p>
                <div className="mt-5 flex items-center gap-1.5 text-xs text-emerald-400">
                  <ShieldCheck className="h-4 w-4" /> Validated Blueprint Case Pattern
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-blue-950/80 via-[#091532] to-cyan-950/70 p-8 sm:p-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h3 className="text-2xl font-bold text-white">Ready to let AI design your optimal cluster?</h3>
              <p className="mt-2 text-sm text-slate-300">
                Chat with our AI Infrastructure Architect to analyze your requirements and pick the winning silicon.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/consultant"
                className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
              >
                Launch AI Chatbot Architect
              </Link>
              <Link
                to="/wizard"
                className="rounded-xl border border-cyan-400/40 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-cyan-200 hover:bg-slate-800 transition"
              >
                Open Manual Form
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
