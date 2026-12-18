export function formatDate(value, { withTime = false } = {}) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(
    'en-IN',
    withTime
      ? {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }
      : { day: 'numeric', month: 'short', year: 'numeric' }
  ).format(date);
}
