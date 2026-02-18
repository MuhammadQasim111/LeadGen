
import React from 'react';
import { RiskLevel } from '../types';

export const RiskBadge: React.FC<{ level: RiskLevel }> = ({ level }) => {
  const styles = {
    low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    medium: 'bg-amber-100 text-amber-800 border-amber-200',
    high: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-widest ${styles[level]}`}>
      {level} Risk
    </span>
  );
};
