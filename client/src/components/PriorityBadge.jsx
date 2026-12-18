import { PRIORITY_STYLES } from '../utils/constants.js';
import { cx } from '../utils/cx.js';

export default function PriorityBadge({ priority }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-600 ring-slate-500/20'
      )}
    >
      {priority}
    </span>
  );
}
