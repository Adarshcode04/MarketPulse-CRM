import React from 'react';

export default function Input({
  label,
  id,
  error,
  helperText,
  icon: Icon,
  rightElement,
  className = '',
  ...props
}) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
        >
          {label}
          {props.required && <span className="text-rose-500 dark:text-[#FB7185] ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B] dark:text-[#94A3B8]">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          id={inputId}
          className={`w-full rounded-lg border bg-white dark:bg-[#0F172A] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8] disabled:bg-[#F1F5F9] dark:disabled:bg-[#1B2940] disabled:text-[#64748B] dark:disabled:text-[#94A3B8] ${
            Icon ? 'pl-9' : 'pl-3.5'
          } ${rightElement ? 'pr-10' : 'pr-3.5'} py-2 ${
            error
              ? 'border-rose-400 dark:border-[#FB7185] focus:border-rose-500 focus:ring-rose-500/15'
              : 'border-[#E2E8F0] dark:border-[#263449] hover:border-slate-300 dark:hover:border-slate-600'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center">{rightElement}</div>
        )}
      </div>
      {error && <p className="text-xs text-rose-600 dark:text-[#FB7185]">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{helperText}</p>
      )}
    </div>
  );
}
