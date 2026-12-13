import React from 'react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#5B5CE2] dark:bg-[#6366F1] text-white hover:bg-[#4B4CD4] dark:hover:bg-[#818CF8] focus-visible:ring-[#5B5CE2] dark:focus-visible:ring-[#818CF8] shadow-xs border border-[#4F50D6] dark:border-[#818CF8]/40',
  secondary:
    'bg-white dark:bg-[#1B2940] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#263449] hover:bg-[#F8FAFC] dark:hover:bg-[#23344F] hover:border-slate-300 dark:hover:border-slate-600 focus-visible:ring-slate-400 shadow-xs',
  danger:
    'bg-[#E11D48] dark:bg-rose-600 text-white hover:bg-rose-700 dark:hover:bg-rose-500 focus-visible:ring-rose-500 shadow-xs border border-rose-600',
  ghost:
    'bg-transparent text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2940] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] focus-visible:ring-slate-400',
  success:
    'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500 shadow-xs border border-emerald-600',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  icon: Icon,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 font-medium rounded-lg transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#0B1120] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children}
    </button>
  );
}
