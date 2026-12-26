import React from 'react';
import { CheckCircle2, BarChart3, Sparkles, DollarSign } from 'lucide-react';

export type BadgeKind = 'verified_spec' | 'published_benchmark' | 'market_estimate' | 'ai_explanation';

export const DataBadge: React.FC<{ kind: BadgeKind; date?: string; source?: string }> = ({ kind, date, source }) => {
  const styles: Record<BadgeKind, { label: string; cls: string; icon: React.ReactNode }> = {
    verified_spec: {
      label: 'Verified Spec',
      cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    published_benchmark: {
      label: 'Published Benchmark',
      cls: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300',
      icon: <BarChart3 className="h-3 w-3" />,
    },
    market_estimate: {
      label: 'Market / Cost Estimate',
      cls: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
      icon: <DollarSign className="h-3 w-3" />,
    },
    ai_explanation: {
      label: 'AI Explanation',
      cls: 'border-blue-500/35 bg-blue-500/10 text-blue-300',
      icon: <Sparkles className="h-3 w-3" />,
    },
  };

  const cfg = styles[kind];
  return (
    <span
      title={source ? `${source}${date ? ` (${date})` : ''}` : cfg.label}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${cfg.cls}`}
    >
      {cfg.icon}
      {cfg.label}
      {date ? <span className="opacity-75">• {date}</span> : null}
    </span>
  );
};
