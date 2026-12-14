import { getStatusVariant } from '../../utils/formatters';

const BADGE_VARIANTS = {
  primary:
    'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-[#252B55] dark:text-[#A5B4FC] dark:border-[#37417A]',
  success:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-[#34D399] dark:border-emerald-500/30',
  warning:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-[#FBBF24] dark:border-amber-500/30',
  danger:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-[#FB7185] dark:border-rose-500/30',
  info:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  purple:
    'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  neutral:
    'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] dark:bg-[#1B2940] dark:text-[#CBD5E1] dark:border-[#263449]',
};

export default function Badge({ children, variant, dot = false, className = '' }) {
  const resolvedVariant = variant || getStatusVariant(children);
  const styles = BADGE_VARIANTS[resolvedVariant] || BADGE_VARIANTS.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-[-0.01em] border whitespace-nowrap ${styles} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
