import React from 'react';

const ACCENT_STYLES = {
  brand:
    'bg-[#EEF2FF] text-[#5B5CE2] border border-[#C7D2FE]/60 dark:bg-[#252B55] dark:text-[#818CF8] dark:border-[#37417A]',
  emerald:
    'bg-emerald-50 text-emerald-600 border border-emerald-200/70 dark:bg-emerald-500/15 dark:text-[#34D399] dark:border-emerald-500/30',
  amber:
    'bg-amber-50 text-amber-600 border border-amber-200/70 dark:bg-amber-500/15 dark:text-[#FBBF24] dark:border-amber-500/30',
  sky: 'bg-sky-50 text-sky-600 border border-sky-200/70 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  violet:
    'bg-[#EEF2FF] text-[#5B5CE2] border border-[#C7D2FE]/60 dark:bg-[#252B55] dark:text-[#818CF8] dark:border-[#37417A]',
  rose: 'bg-rose-50 text-rose-600 border border-rose-200/70 dark:bg-rose-500/15 dark:text-[#FB7185] dark:border-rose-500/30',
};

export default function StatCard({ title, value, delta, deltaLabel, icon: Icon, accent = 'brand' }) {
  const isPositive = String(delta || '').startsWith('+');

  return (
    <div className="group h-full flex flex-col justify-between bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-4 sm:p-5 shadow-card hover:shadow-card-hover hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] leading-snug">
            {title}
          </p>
          <p className="text-[26px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-2 tracking-[-0.025em] leading-none tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              ACCENT_STYLES[accent] || ACCENT_STYLES.brand
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {(delta || deltaLabel) && (
        <div className="mt-4 pt-3 border-t border-[#EDF2F7] dark:border-[#263449] flex flex-wrap items-center gap-1.5 text-xs">
          {delta && (
            <span
              className={`font-semibold whitespace-nowrap shrink-0 tabular-nums px-1.5 py-0.5 rounded-md ${
                isPositive
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-[#34D399]'
                  : 'bg-[#F1F5F9] text-[#0F172A] dark:bg-[#1B2940] dark:text-[#CBD5E1]'
              }`}
            >
              {delta}
            </span>
          )}
          {deltaLabel && (
            <span className="text-[#64748B] dark:text-[#94A3B8] leading-snug">{deltaLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
