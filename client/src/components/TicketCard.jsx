import { Link } from 'react-router-dom';
import { Calendar, MapPin, UserCheck } from 'lucide-react';
import PriorityBadge from './PriorityBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../utils/formatDate.js';

export default function TicketCard({ ticket }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link
            to={`/tickets/${ticket.id}`}
            className="text-base font-semibold text-slate-900 hover:text-indigo-700"
          >
            {ticket.title}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {ticket.hostelBlock} · Room {ticket.roomNumber}
            </span>
            <span>{ticket.category}</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(ticket.createdAt)}
            </span>
            {ticket.assignedTo ? (
              <span className="inline-flex items-center gap-1">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {ticket.assignedTo}
              </span>
            ) : null}
          </div>
          {ticket.createdBy?.name ? (
            <p className="mt-2 text-xs text-slate-500">Reported by {ticket.createdBy.name}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>
    </article>
  );
}
