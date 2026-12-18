export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export const TICKET_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Carpentry',
  'Internet',
  'Cleaning',
  'Other',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High'];

export const STATUS_STYLES = {
  Open: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'In Progress': 'bg-amber-50 text-amber-800 ring-amber-600/20',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Closed: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

export const PRIORITY_STYLES = {
  Low: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Medium: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  High: 'bg-red-50 text-red-700 ring-red-600/20',
};

export const ALLOWED_NEXT_STATUSES = {
  Open: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Closed', 'In Progress'],
  Closed: ['Open'],
};

export const RESIDENT_ALLOWED_TRANSITIONS = new Set([
  'Resolved->Closed',
  'Resolved->In Progress',
]);

export const ADMIN_ONLY_TRANSITIONS = new Set([
  'Open->In Progress',
  'In Progress->Resolved',
  'Closed->Open',
]);

export const TRANSITION_LABELS = {
  'Open->In Progress': 'Start Progress',
  'In Progress->Resolved': 'Mark Resolved',
  'Resolved->Closed': 'Confirm Fix & Close',
  'Resolved->In Progress': 'Reopen Issue',
  'Closed->Open': 'Reopen Ticket',
};

export const CONFIRM_TRANSITIONS = new Set([
  'Resolved->Closed',
  'Resolved->In Progress',
  'Closed->Open',
]);
