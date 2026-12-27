import React from 'react';
import { Sparkles } from 'lucide-react';

export function DemoDataBadge({ label = 'Illustrative Demo Data', compact = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-copper-200/80 bg-copper-50/90 text-copper-700 font-semibold whitespace-nowrap ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
      title="Figures shown are synthetic demo data for portfolio demonstration."
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-copper-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-copper-500" />
      </span>
      <Sparkles className="h-3 w-3 text-copper-500" />
      {label}
    </span>
  );
}

