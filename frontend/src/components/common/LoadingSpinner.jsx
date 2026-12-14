export default function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  const sizeClass =
    size === 'sm'
      ? 'w-4 h-4 border-2'
      : size === 'lg'
        ? 'w-8 h-8 border-[3px]'
        : 'w-6 h-6 border-2';

  return (
    <div
      className="flex items-center justify-center gap-2.5 py-6 text-[#64748B] dark:text-[#94A3B8]"
      role="status"
      aria-live="polite"
    >
      <span
        className={`${sizeClass} rounded-full border-[#E2E8F0] dark:border-[#263449] border-t-[#5B5CE2] dark:border-t-[#818CF8] animate-spin`}
      />
      {label && <span className="text-xs font-medium tracking-[-0.01em]">{label}</span>}
    </div>
  );
}
