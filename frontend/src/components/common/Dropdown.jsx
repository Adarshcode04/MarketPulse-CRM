import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Dropdown({
  trigger,
  label = 'Options',
  items = [],
  align = 'right',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      {trigger ? (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="inline-flex items-center focus:outline-none"
        >
          {trigger}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="inline-flex items-center gap-1.5 h-9 px-3 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#23344F] shadow-xs transition-colors"
        >
          <span>{label}</span>
          <ChevronDown className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
        </button>
      )}

      {open && (
        <div
          role="menu"
          className={`absolute z-30 mt-2 w-52 rounded-xl bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] shadow-lg py-1.5 animate-popover-in ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {items.map((item, idx) => {
            if (item.divider) {
              return <div key={`div-${idx}`} className="my-1 border-t border-[#EDF2F7] dark:border-[#263449]" />;
            }
            const Icon = item.icon;
            return (
              <button
                key={item.label || idx}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`w-full px-3.5 py-2 text-left text-sm flex items-center gap-2.5 transition-colors ${
                  item.danger
                    ? 'text-rose-600 dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15'
                    : 'text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#23344F]'
                }`}
              >
                {Icon && <Icon className="w-4 h-4 shrink-0 opacity-75" />}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
