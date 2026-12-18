import { STATUS_STYLES } from '../utils/constants.js';
import { cx } from '../utils/cx.js';

export default function StatusBadge({ status }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        STATUS_STYLES[status] || 'bg-slate-100 text-slate-600 ring-slate-500/20'
      )}
    >
      {status}
    </span>
  );
}
