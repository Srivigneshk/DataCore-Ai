import React from 'react';

export const ArchitectureVisual: React.FC = () => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-[#091229] via-[#060B19] to-[#040711] p-5 shadow-2xl glow-cyan">
      <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
        <span className="font-mono text-cyan-300">DATACORE // TOPOLOGY BLUEPRINT</span>
        <span className="flex items-center gap-1.5 text-emerald-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Engine Ready
        </span>
      </div>

      <svg viewBox="0 0 540 310" className="w-full h-auto" role="img" aria-label="AI Data Center Silicon and Rack Topology">
        <defs>
          <linearGradient id="cyanGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id="rackGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F1B38" />
            <stop offset="100%" stopColor="#070C1B" />
          </linearGradient>
        </defs>

        {/* Subtle grid */}
        <g stroke="#1E293B" strokeWidth="0.7" opacity="0.6">
          <line x1="0" y1="60" x2="540" y2="60" />
          <line x1="0" y1="155" x2="540" y2="155" />
          <line x1="0" y1="250" x2="540" y2="250" />
          <line x1="135" y1="0" x2="135" y2="310" />
          <line x1="270" y1="0" x2="270" y2="310" />
          <line x1="405" y1="0" x2="405" y2="310" />
        </g>

        {/* Interconnect lines */}
        <path d="M145 95 L235 95" stroke="#22D3EE" strokeWidth="2" strokeDasharray="5 4" />
        <path d="M305 95 L395 95" stroke="#3B82F6" strokeWidth="2" strokeDasharray="5 4" />
        <path d="M270 140 L270 185" stroke="#06B6D4" strokeWidth="2" />
        <path d="M100 140 L100 185 L270 185 L440 185 L440 140" fill="none" stroke="#1D4ED8" strokeWidth="1.6" />

        {/* Node 1: Host CPU Silicon */}
        <rect x="35" y="45" width="130" height="95" rx="12" fill="url(#rackGrad)" stroke="#3B82F6" strokeWidth="1.5" />
        <rect x="52" y="60" width="96" height="36" rx="6" fill="#0B1733" stroke="#38BDF8" strokeWidth="1" />
        <text x="100" y="77" textAnchor="middle" fill="#E0F2FE" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">EPYC 9755 / XEON 6</text>
        <text x="100" y="90" textAnchor="middle" fill="#38BDF8" fontSize="8" fontFamily="JetBrains Mono">128C • PCIe 5.0 x128</text>
        <text x="100" y="114" textAnchor="middle" fill="#94A3B8" fontSize="9">Host Compute Tier</text>
        <text x="100" y="128" textAnchor="middle" fill="#34D399" fontSize="8.5" fontFamily="JetBrains Mono">VERIFIED SPEC</text>

        {/* Node 2: AI Engine Core */}
        <rect x="205" y="38" width="130" height="104" rx="14" fill="url(#rackGrad)" stroke="url(#cyanGrad)" strokeWidth="2" />
        <circle cx="270" cy="78" r="21" fill="#082F49" stroke="#22D3EE" strokeWidth="1.5" />
        <text x="270" y="81" textAnchor="middle" fill="#ECFEFF" fontSize="10" fontWeight="800" fontFamily="Plus Jakarta Sans">AI ENGINE</text>
        <text x="270" y="115" textAnchor="middle" fill="#CBD5E1" fontSize="8.5">Compatibility &amp; TCO</text>
        <text x="270" y="129" textAnchor="middle" fill="#22D3EE" fontSize="8" fontFamily="JetBrains Mono">3-TIER SCORING</text>

        {/* Node 3: GPU Accelerator Cluster */}
        <rect x="375" y="45" width="130" height="95" rx="12" fill="url(#rackGrad)" stroke="#06B6D4" strokeWidth="1.5" />
        <rect x="390" y="58" width="100" height="38" rx="6" fill="#082F49" stroke="#06B6D4" strokeWidth="1" />
        <text x="440" y="75" textAnchor="middle" fill="#ECFEFF" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">B200 / H200 / MI325X</text>
        <text x="440" y="89" textAnchor="middle" fill="#67E8F9" fontSize="8" fontFamily="JetBrains Mono">HBM3e • NVLink / OAM</text>
        <text x="440" y="114" textAnchor="middle" fill="#94A3B8" fontSize="9">Accelerator Fabric</text>
        <text x="440" y="128" textAnchor="middle" fill="#34D399" fontSize="8.5" fontFamily="JetBrains Mono">MLPERF GROUNDED</text>

        {/* Bottom Rack Infrastructure Bar */}
        <rect x="50" y="192" width="440" height="92" rx="12" fill="url(#rackGrad)" stroke="#334155" strokeWidth="1.4" />
        <text x="72" y="216" fill="#F8FAFC" fontSize="11" fontWeight="700">400GbE / NDR InfiniBand Leaf-Spine &amp; Thermal Envelope</text>

        {/* Mini Rack KPI Pills */}
        <rect x="72" y="230" width="122" height="38" rx="8" fill="#0F172A" stroke="#1E3A8A" />
        <text x="84" y="246" fill="#94A3B8" fontSize="8.5">OPTION A</text>
        <text x="84" y="260" fill="#38BDF8" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">Budget Optimized</text>

        <rect x="209" y="230" width="122" height="38" rx="8" fill="#0F172A" stroke="#0891B2" />
        <text x="221" y="246" fill="#94A3B8" fontSize="8.5">OPTION B</text>
        <text x="221" y="260" fill="#22D3EE" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">Balanced Growth</text>

        <rect x="346" y="230" width="122" height="38" rx="8" fill="#0F172A" stroke="#2563EB" />
        <text x="358" y="246" fill="#94A3B8" fontSize="8.5">OPTION C</text>
        <text x="358" y="260" fill="#A5F3FC" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">High Performance</text>
      </svg>
    </div>
  );
};
