import React from 'react';

export default function PageHeader({ title, subtitle, actions, breadcrumb }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div className="min-w-0">
        {breadcrumb && (
          <div className="mb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {breadcrumb}
          </div>
        )}
        <h1 className="text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-[-0.025em] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-1 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
}
