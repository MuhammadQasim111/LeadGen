
import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  comparison?: string | number;
  comparisonLabel?: string;
  trend?: 'up' | 'down' | 'flat';
  format?: 'currency' | 'percent' | 'number';
}

export const MetricCard: React.FC<MetricCardProps> = ({ 
  label, 
  value, 
  comparison, 
  comparisonLabel, 
  trend,
  format = 'number' 
}) => {
  const formatValue = (val: any) => {
    if (format === 'currency') return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
    if (format === 'percent') return `${val}%`;
    return val.toLocaleString();
  };

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">{label}</span>
        {trend && (
          <span className={`text-xs px-2 py-1 rounded-full font-bold ${
            trend === 'up' ? 'bg-emerald-50 text-emerald-700' : 
            trend === 'down' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
          }`}>
            {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-slate-900">{formatValue(value)}</div>
      {comparison && (
        <div className="mt-2 text-xs text-slate-400">
          <span className="font-semibold">{formatValue(comparison)}</span> {comparisonLabel || 'avg'}
        </div>
      )}
    </div>
  );
};
