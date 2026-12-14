import React from 'react';
import { getIntentMeta } from '../../utils/formatters';

export default function IntentScoreBadge({ score, showBar = true }) {
  const numeric = Number(score) || 0;
  const meta = getIntentMeta(numeric);

  return (
    <div className="flex items-center gap-2.5 min-w-[110px]">
      <span className={`text-xs font-mono font-semibold tabular-nums w-7 ${meta.textClass}`}>
        {numeric}
      </span>
      {showBar && (
        <div className="flex-1 h-1.5 bg-[#F1F5F9] dark:bg-[#1B2940] rounded-full overflow-hidden max-w-[72px]">
          <div
            className={`h-full rounded-full ${meta.barClass}`}
            style={{ width: `${Math.min(100, Math.max(0, numeric))}%` }}
          />
        </div>
      )}
    </div>
  );
}
