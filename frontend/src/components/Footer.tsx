import React from 'react';
import { Link } from 'react-router-dom';
import { Cpu, ShieldCheck, Database } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-[#03060E] py-14 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-400">
                <Cpu className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-extrabold text-white">
                DATACORE <span className="text-cyan-400">AI</span>
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Enterprise-grade intelligent data center planning and hardware recommendation platform. Grounded in
              verified Intel Xeon, AMD EPYC, NVIDIA Grace, Hopper, Blackwell, and AMD Instinct silicon specifications.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Hardware Datasheets
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-cyan-300">
                <Database className="h-3.5 w-3.5" />
                Transparent TCO & Power Models
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/analyze" className="hover:text-cyan-400 transition">Infrastructure Analysis</Link></li>
              <li><Link to="/compare" className="hover:text-cyan-400 transition">Hardware Comparison</Link></li>
              <li><Link to="/calculator" className="hover:text-cyan-400 transition">TCO Cost Calculator</Link></li>
              <li><Link to="/consultant" className="hover:text-cyan-400 transition">AI Hardware Consultant</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Portals & Governance</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/dashboard" className="hover:text-cyan-400 transition">Customer Dashboard</Link></li>
              <li><Link to="/admin" className="hover:text-cyan-400 transition">Admin CRUD Console</Link></li>
              <li><Link to="/login" className="hover:text-cyan-400 transition">Enterprise Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} DATACORE AI Technologies. Built for enterprise infrastructure architects.</p>
          <p>Specs verified 2026-12-22 • Market prices & kWh totals are labeled engineering estimates.</p>
        </div>
      </div>
    </footer>
  );
};
