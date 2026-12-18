import { Loader2 } from 'lucide-react';
import { cx } from '../utils/cx.js';

export default function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' };

  return (
    <Loader2
      className={cx('animate-spin text-indigo-600', sizes[size], className)}
      aria-hidden="true"
    />
  );
}

export function FullPageSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50" role="status">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}
