import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  badgeType?: 'success' | 'warning' | 'info' | 'neutral';
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeType = 'neutral',
}: StatCardProps) {
  const badgeStyles = {
    success: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400',
    warning: 'bg-amber-950/80 border-amber-500/40 text-amber-400',
    info: 'bg-blue-950/80 border-blue-500/40 text-blue-400',
    neutral: 'bg-novaro-darkgrey border-novaro-border text-novaro-silver',
  };

  return (
    <div className="p-6 rounded-2xl bg-novaro-charcoal/90 border border-novaro-border shadow-card hover:border-novaro-silver/30 transition-all flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase font-mono tracking-wider text-novaro-silver">
          {title}
        </span>
        <div className="w-9 h-9 rounded-xl bg-novaro-darkgrey border border-novaro-border flex items-center justify-center text-white">
          <Icon className="w-4 h-4 text-novaro-silver" />
        </div>
      </div>

      <div>
        <div className="text-3xl font-black font-mono text-white tracking-tight">
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-novaro-muted mt-1 leading-normal">
            {subtitle}
          </p>
        )}
      </div>

      {badge && (
        <div className="pt-2 border-t border-novaro-border/60">
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${badgeStyles[badgeType]}`}
          >
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
