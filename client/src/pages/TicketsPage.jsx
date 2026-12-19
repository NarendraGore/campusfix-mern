import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FilterX, Plus, Search, Ticket } from 'lucide-react';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LinkButton from '../components/LinkButton.jsx';
import TicketCard from '../components/TicketCard.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useTickets } from '../hooks/useTickets.js';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../utils/constants.js';

const PAGE_SIZE = 10;

function TicketListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-full bg-slate-200" />
              <div className="h-6 w-16 rounded-full bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TicketsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const status = searchParams.get('status') || '';
  const category = searchParams.get('category') || '';
  const priority = searchParams.get('priority') || '';
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(q);
  const lastAppliedQ = useRef(q);
  const debouncedSearch = useDebounce(searchInput, 300);

  const hasActiveFilters = Boolean(q || status || category || priority);

  const updateParams = useCallback(
    (updates) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(updates).forEach(([key, value]) => {
          if (value === '' || value === undefined || value === null) {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        });
        if (!('page' in updates)) next.delete('page');
        return next;
      });
    },
    [setSearchParams]
  );

  useEffect(() => {
    // Only apply the debounced value once it has caught up with the input.
    // This prevents a stale debounce from re-applying a search right after Clear.
    if (debouncedSearch !== searchInput) return;

    const trimmedSearch = debouncedSearch.trim();
    if (trimmedSearch !== q) {
      updateParams({ q: trimmedSearch || undefined });
    }
  }, [debouncedSearch, searchInput, q, updateParams]);

  useEffect(() => {
    if (lastAppliedQ.current !== q) {
      lastAppliedQ.current = q;
      setSearchInput(q);
    }
  }, [q]);

  const filters = { q, status, category, priority, page, limit: PAGE_SIZE };
  const { tickets, meta, loading, error, refetch } = useTickets(filters);

  function handleClearFilters() {
    setSearchInput('');
    lastAppliedQ.current = '';
    setSearchParams(new URLSearchParams());
  }

  function goToPage(nextPage) {
    updateParams({ page: nextPage <= 1 ? undefined : nextPage });
  }

  const total = meta?.total ?? 0;
  const totalPages = meta?.totalPages || 1;
  const currentPage = meta?.page || page;
  const rangeStart = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isAdmin ? 'All Tickets' : 'My Tickets'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Search, filter, and manage every maintenance request on campus.'
              : 'Every maintenance issue you have reported, in one place.'}
          </p>
        </div>
        <LinkButton to="/tickets/new">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Ticket
        </LinkButton>
      </div>

      <section
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        aria-label="Ticket filters"
      >
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_10rem_10rem_10rem_auto] lg:items-end">
          <div>
            <label htmlFor="ticket-search" className="mb-1.5 block text-sm font-medium text-slate-700">
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="ticket-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search title or description..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-status" className="mb-1.5 block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(event) => updateParams({ status: event.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500"
            >
              <option value="">All statuses</option>
              {TICKET_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="mb-1.5 block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(event) => updateParams({ category: event.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500"
            >
              <option value="">All categories</option>
              {TICKET_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority" className="mb-1.5 block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              id="filter-priority"
              value={priority}
              onChange={(event) => updateParams({ priority: event.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500"
            >
              <option value="">All priorities</option>
              {TICKET_PRIORITIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="secondary"
            onClick={handleClearFilters}
            disabled={!hasActiveFilters && !searchInput}
            className="lg:mb-0"
          >
            <FilterX className="h-4 w-4" aria-hidden="true" />
            Clear
          </Button>
        </div>
      </section>

      {loading ? <TicketListSkeleton /> : null}

      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}

      {!loading && !error && tickets.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={hasActiveFilters ? 'No tickets match your filters' : 'No tickets yet'}
          description={
            hasActiveFilters
              ? 'Try a different search term or clear the filters to see all tickets.'
              : isAdmin
                ? 'Once residents report maintenance issues, they will appear here.'
                : 'Report a maintenance issue and you can track its progress here.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear filters
              </Button>
            ) : (
              <LinkButton to="/tickets/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Ticket
              </LinkButton>
            )
          }
        />
      ) : null}

      {!loading && !error && tickets.length > 0 ? (
        <>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <p>
              Showing <span className="font-semibold text-slate-900">{rangeStart}</span>–
              <span className="font-semibold text-slate-900">{rangeEnd}</span> of{' '}
              <span className="font-semibold text-slate-900">{total}</span>{' '}
              {total === 1 ? 'ticket' : 'tickets'}
            </p>
          </div>

          <div className="space-y-3">
            {tickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>

          {totalPages > 1 ? (
            <nav className="flex items-center justify-between gap-4" aria-label="Pagination">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <p className="text-sm text-slate-600">
                Page <span className="font-semibold text-slate-900">{currentPage}</span> of{' '}
                <span className="font-semibold text-slate-900">{totalPages}</span>
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
