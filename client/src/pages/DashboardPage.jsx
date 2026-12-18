import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderOpen,
  Inbox,
  Plus,
  Ticket,
} from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LinkButton from '../components/LinkButton.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { fetchDashboardStats } from '../api/dashboard.api.js';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../utils/apiError.js';
import { TICKET_CATEGORIES } from '../utils/constants.js';
import { formatDate } from '../utils/formatDate.js';

const STAT_CARDS = [
  { key: 'total', label: 'Total Tickets', icon: FolderOpen, tone: 'bg-slate-100 text-slate-700' },
  { key: 'Open', label: 'Open', icon: Inbox, tone: 'bg-blue-50 text-blue-700' },
  {
    key: 'In Progress',
    label: 'In Progress',
    icon: Clock,
    tone: 'bg-amber-50 text-amber-800',
  },
  {
    key: 'Resolved',
    label: 'Resolved',
    icon: CheckCircle2,
    tone: 'bg-emerald-50 text-emerald-700',
  },
  { key: 'Closed', label: 'Closed', icon: Ticket, tone: 'bg-slate-100 text-slate-600' },
];

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden="true">
      <div className="h-8 w-64 rounded bg-slate-200" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-28 rounded-xl border border-slate-200 bg-white p-4">
            <div className="h-4 w-20 rounded bg-slate-200" />
            <div className="mt-4 h-8 w-12 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-80 rounded-xl border border-slate-200 bg-white lg:col-span-2" />
        <div className="h-80 rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;

    fetchDashboardStats()
      .then((data) => {
        if (ignore) return;
        setStats(data);
        setError('');
        setLoading(false);
      })
      .catch((requestError) => {
        if (ignore) return;
        setStats(null);
        setError(getApiError(requestError).message);
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

  function retryLoad() {
    setLoading(true);
    setError('');
    setAttempt((value) => value + 1);
  }

  const firstName = user?.name?.split(' ')[0] || 'there';

  if (loading) {
    return (
      <div>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <ErrorState message={error} onRetry={retryLoad} />
      </div>
    );
  }

  if (!stats) return null;

  const maxCategoryCount = Math.max(1, ...Object.values(stats.byCategory));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            {isAdmin ? 'Admin overview' : 'Your maintenance overview'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Monitor maintenance requests across campus and keep tickets moving.'
              : 'Track the status of the issues you have reported.'}
          </p>
        </div>
        <LinkButton to="/tickets/new">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Ticket
        </LinkButton>
      </div>

      {isAdmin && stats.unassignedOpen > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                {stats.unassignedOpen} open {stats.unassignedOpen === 1 ? 'ticket needs' : 'tickets need'} staff assignment
              </p>
              <p className="text-xs text-amber-800">
                Assign a staff member so residents know someone is looking into it.
              </p>
            </div>
          </div>
          <Link
            to="/tickets?status=Open"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-amber-900 hover:text-amber-700"
          >
            Review open tickets
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <section aria-label="Ticket summary">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {STAT_CARDS.map(({ key, label, icon: Icon, tone }) => {
            const value = key === 'total' ? stats.total : stats.byStatus[key];
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm first:col-span-2 lg:first:col-span-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {label}
                  </p>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Tickets by Category</h2>
          <p className="mt-0.5 text-xs text-slate-500">Where maintenance issues are coming from</p>

          <div className="mt-5 space-y-4">
            {TICKET_CATEGORIES.map((category) => {
              const count = stats.byCategory[category] || 0;
              const width = Math.round((count / maxCategoryCount) * 100);
              return (
                <div key={category}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{category}</span>
                    <span className="font-semibold text-slate-900">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Tickets</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isAdmin ? 'Latest tickets across campus' : 'Your latest maintenance requests'}
              </p>
            </div>
            <Link
              to="/tickets"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {stats.recentTickets.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon={Ticket}
                title="No tickets yet"
                description={
                  isAdmin
                    ? 'Tickets reported by residents will appear here.'
                    : 'Report a maintenance issue and it will show up here.'
                }
                action={
                  <LinkButton to="/tickets/new" size="sm">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Report an issue
                  </LinkButton>
                }
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {stats.recentTickets.map((ticket) => (
                <li key={ticket.id} className="py-3 first:pt-0 last:pb-0">
                  <Link to={`/tickets/${ticket.id}`} className="group block">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                          {ticket.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {ticket.hostelBlock} · Room {ticket.roomNumber} · {ticket.category} ·{' '}
                          {formatDate(ticket.createdAt)}
                          {isAdmin && ticket.createdBy?.name
                            ? ` · by ${ticket.createdBy.name}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={ticket.status} />
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
