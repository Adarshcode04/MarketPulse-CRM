import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon = Inbox,
  title = 'No records found',
  description = 'Try adjusting your search or filter criteria.',
  action,
}) {
  const IconComponent = icon;

  return (
    <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
      <div className="w-11 h-11 rounded-xl bg-[#F1F5F9] dark:bg-[#1B2940] text-[#64748B] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#263449] flex items-center justify-center mb-3.5">
        <IconComponent className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-[-0.01em]">
        {title}
      </h3>
      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-sm leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
