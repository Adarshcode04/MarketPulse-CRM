import React from 'react';

export default function Card({
  title,
  subtitle,
  action,
  children,
  className = '',
  bodyClassName = 'p-5',
  noPadding = false,
}) {
  return (
    <section
      className={`bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-card transition-colors duration-200 overflow-hidden ${className}`}
    >
      {(title || action) && (
        <header className="px-5 py-4 border-b border-[#EDF2F7] dark:border-[#263449] flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#151F32]">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-[-0.01em] truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </header>
      )}
      <div className={noPadding ? '' : bodyClassName}>{children}</div>
    </section>
  );
}
