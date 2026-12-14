import React from 'react';

export default function Select({
  label,
  id,
  error,
  options = [],
  placeholder,
  className = '',
  ...props
}) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
        >
          {label}
          {props.required && <span className="text-rose-500 dark:text-[#FB7185] ml-0.5">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full h-9 rounded-lg border bg-white dark:bg-[#0F172A] px-3 text-sm text-[#0F172A] dark:text-[#F1F5F9] shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8] disabled:bg-[#F1F5F9] dark:disabled:bg-[#1B2940] ${
          error
            ? 'border-rose-400 dark:border-[#FB7185] focus:border-rose-500 focus:ring-rose-500/15'
            : 'border-[#E2E8F0] dark:border-[#263449] hover:border-slate-300 dark:hover:border-slate-600'
        } ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'object' ? opt.value : opt;
          const text = typeof opt === 'object' ? opt.label : opt;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
      {error && <p className="text-xs text-rose-600 dark:text-[#FB7185]">{error}</p>}
    </div>
  );
}
