import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Send,
  User,
  UserCheck,
} from 'lucide-react';
import Button from '../components/Button.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { Input, Textarea } from '../components/FormControls.jsx';
import LinkButton from '../components/LinkButton.jsx';
import PriorityBadge from '../components/PriorityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import TicketStatusControls from '../components/TicketStatusControls.jsx';
import { getAvailableTransitions } from '../utils/ticketPermissions.js';
import {
  addComment,
  assignTicket,
  fetchTicket,
  updateTicketStatus,
} from '../api/tickets.api.js';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../utils/apiError.js';
import { CONFIRM_TRANSITIONS } from '../utils/constants.js';
import { formatDate } from '../utils/formatDate.js';
import { validateComment } from '../utils/validators.js';

const RESIDENT_HINTS = {
  Open: 'This ticket is waiting for the maintenance team to start work.',
  'In Progress': 'The maintenance team is working on this issue. Add a comment if you have more details.',
  Closed: 'This ticket is closed. If the problem returns, ask an admin to reopen it.',
};

function hasAssignmentChanged(ticket, assignInput) {
  return (ticket.assignedTo || '') !== assignInput.trim();
}

export default function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadedKey, setLoadedKey] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadError, setLoadError] = useState(null);

  const [assignInput, setAssignInput] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [statusLoading, setStatusLoading] = useState(null);
  const [confirmNextStatus, setConfirmNextStatus] = useState(null);

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const requestKey = `${id}|${reloadToken}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let ignore = false;

    fetchTicket(id)
      .then((data) => {
        if (ignore) return;
        setTicket(data.ticket);
        setComments(data.comments);
        setAssignInput(data.ticket.assignedTo || '');
        setLoadError(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        if (ignore) return;
        setTicket(null);
        setComments([]);
        setLoadError({
          message: getApiError(error).message,
          status: error?.response?.status ?? null,
        });
        setLoadedKey(requestKey);
      });

    return () => {
      ignore = true;
    };
  }, [id, requestKey]);

  async function refreshTicket() {
    try {
      const data = await fetchTicket(id);
      setTicket(data.ticket);
      setComments(data.comments);
      setAssignInput(data.ticket.assignedTo || '');
    } catch {
      // Keep the last known ticket on screen if a background refresh fails.
    }
  }

  function retryLoad() {
    setLoadError(null);
    setLoadedKey(null);
    setReloadToken((value) => value + 1);
  }

  async function performTransition(nextStatus) {
    setStatusLoading(nextStatus);
    try {
      await updateTicketStatus(id, nextStatus);
      setConfirmNextStatus(null);
      toast.success(
        nextStatus === 'Closed'
          ? 'Ticket closed. Thanks for confirming the fix!'
          : `Status updated to ${nextStatus}`
      );
      await refreshTicket();
    } catch (error) {
      toast.error(getApiError(error).message);
      setConfirmNextStatus(null);
    } finally {
      setStatusLoading(null);
    }
  }

  function handleTransitionClick(nextStatus) {
    if (!ticket) return;

    if (CONFIRM_TRANSITIONS.has(`${ticket.status}->${nextStatus}`)) {
      setConfirmNextStatus(nextStatus);
      return;
    }

    performTransition(nextStatus);
  }

  async function handleAssignSubmit(event) {
    event.preventDefault();
    if (!ticket) return;

    const trimmed = assignInput.trim();
    setAssigning(true);
    try {
      await assignTicket(id, trimmed || null);
      toast.success(trimmed ? `Assigned to ${trimmed}` : 'Assignment cleared');
      await refreshTicket();
    } catch (error) {
      toast.error(getApiError(error).message);
    } finally {
      setAssigning(false);
    }
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();

    const validationError = validateComment(commentText);
    setCommentError(validationError);
    if (validationError) return;

    setCommentSubmitting(true);
    try {
      const comment = await addComment(id, commentText.trim());
      setComments((current) => [...current, comment]);
      setCommentText('');
      toast.success('Comment posted');
    } catch (error) {
      const message = getApiError(error).message;
      setCommentError(message);
      toast.error(message);
    } finally {
      setCommentSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl animate-pulse space-y-6" aria-hidden="true">
        <div className="h-4 w-28 rounded bg-slate-200" />
        <div className="h-56 rounded-xl border border-slate-200 bg-white" />
        <div className="h-40 rounded-xl border border-slate-200 bg-white" />
        <div className="h-64 rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (loadError || !ticket) {
    const canRetry = ![400, 403, 404].includes(loadError?.status);
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Link
          to="/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to tickets
        </Link>
        <ErrorState
          message={loadError?.message || 'Ticket could not be loaded.'}
          onRetry={canRetry ? retryLoad : undefined}
        />
        {!canRetry ? (
          <div className="text-center">
            <LinkButton to="/tickets" variant="secondary">
              Return to tickets
            </LinkButton>
          </div>
        ) : null}
      </div>
    );
  }

  const availableTransitions = getAvailableTransitions(ticket, user);
  const isClosed = ticket.status === 'Closed';
  const confirmCopy =
    confirmNextStatus === 'Closed'
      ? {
          title: 'Close this ticket?',
          message:
            'This confirms the issue is fixed and closes the ticket. Closed tickets can only be reopened by an admin.',
          confirmLabel: 'Confirm Fix & Close',
          tone: 'primary',
        }
      : confirmNextStatus === 'In Progress'
        ? {
            title: 'Reopen this issue?',
            message:
              'This moves the ticket back to In Progress so the maintenance team can take another look.',
            confirmLabel: 'Reopen Issue',
            tone: 'danger',
          }
        : {
            title: 'Reopen this ticket?',
            message:
              'This moves the closed ticket back to Open. You can assign staff again after reopening it.',
            confirmLabel: 'Reopen Ticket',
            tone: 'danger',
          };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/tickets"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to tickets
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Ticket #{ticket.id.slice(-6)}
            </p>
            <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900">
              {ticket.title}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>

        <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Location</dt>
            <dd>
              <span className="font-medium text-slate-900">{ticket.hostelBlock}</span> · Room{' '}
              {ticket.roomNumber}
            </dd>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Category</dt>
            <dd>{ticket.category}</dd>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <User className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Reported by</dt>
            <dd>
              Reported by{' '}
              <span className="font-medium text-slate-900">
                {ticket.createdBy?.name || 'Unknown resident'}
              </span>
            </dd>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Reported on</dt>
            <dd>Reported on {formatDate(ticket.createdAt, { withTime: true })}</dd>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <UserCheck className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Assigned staff</dt>
            <dd>
              {ticket.assignedTo ? (
                <>
                  Assigned to <span className="font-medium text-slate-900">{ticket.assignedTo}</span>
                </>
              ) : (
                'Not assigned yet'
              )}
            </dd>
          </div>
          {ticket.resolvedAt ? (
            <div className="flex items-center gap-2 text-slate-600">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
              <dt className="sr-only">Resolved on</dt>
              <dd>Resolved on {formatDate(ticket.resolvedAt, { withTime: true })}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-semibold text-slate-900">Description</h2>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
            {ticket.description}
          </p>
        </div>
      </section>

      {isAdmin ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Admin Controls</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Assign a staff member and move the ticket through its workflow.
          </p>

          <form onSubmit={handleAssignSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Assigned staff"
                id="assigned-to"
                name="assignedTo"
                placeholder="e.g. Ramesh - Electrician"
                value={assignInput}
                disabled={isClosed}
                hint={
                  isClosed
                    ? 'Reopen this closed ticket before assigning staff.'
                    : 'Leave blank and save to clear the assignment.'
                }
                onChange={(event) => setAssignInput(event.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              loading={assigning}
              disabled={isClosed || !hasAssignmentChanged(ticket, assignInput)}
              className="sm:mb-6"
            >
              Save Assignment
            </Button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">Update Status</h3>
            {availableTransitions.length > 0 ? (
              <div className="mt-3">
                <TicketStatusControls
                  ticket={ticket}
                  user={user}
                  onTransition={handleTransitionClick}
                  loadingStatus={statusLoading}
                />
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No status changes are available.</p>
            )}
          </div>
        </section>
      ) : null}

      {!isAdmin && availableTransitions.length > 0 ? (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50 p-6">
          <h2 className="text-base font-semibold text-slate-900">Was your issue resolved?</h2>
          <p className="mt-1 text-sm text-slate-600">
            Confirm the fix to close this ticket, or reopen it if the problem is still there.
          </p>
          <div className="mt-4">
            <TicketStatusControls
              ticket={ticket}
              user={user}
              onTransition={handleTransitionClick}
              loadingStatus={statusLoading}
            />
          </div>
        </section>
      ) : null}

      {!isAdmin && availableTransitions.length === 0 && RESIDENT_HINTS[ticket.status] ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-sm">
          {RESIDENT_HINTS[ticket.status]}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-slate-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Comments <span className="font-normal text-slate-500">({comments.length})</span>
          </h2>
        </div>

        {comments.length === 0 ? (
          <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">
            No comments yet. Add a note if you have more details or an update.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {comments.map((comment) => {
              const authorName = comment.author?.name || 'Unknown user';
              const initial = authorName.charAt(0).toUpperCase();
              return (
                <li key={comment.id} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {initial}
                  </span>
                  <div className="min-w-0 flex-1 rounded-lg bg-slate-50 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{authorName}</span>
                      {comment.author?.role === 'admin' ? (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                          Admin
                        </span>
                      ) : null}
                      <span className="text-xs text-slate-500">
                        {formatDate(comment.createdAt, { withTime: true })}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                      {comment.message}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleCommentSubmit} noValidate className="mt-6 border-t border-slate-100 pt-5">
          <Textarea
            label="Add a comment"
            id="comment-message"
            name="message"
            rows={3}
            placeholder="Share an update or ask a question..."
            value={commentText}
            error={commentError}
            hint={`${commentText.trim().length}/500 characters`}
            onChange={(event) => {
              setCommentText(event.target.value);
              if (commentError) setCommentError('');
            }}
          />
          <div className="mt-3 flex justify-end">
            <Button type="submit" loading={commentSubmitting}>
              {!commentSubmitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
              {commentSubmitting ? 'Posting...' : 'Post Comment'}
            </Button>
          </div>
        </form>
      </section>

      <ConfirmDialog
        open={Boolean(confirmNextStatus)}
        title={confirmCopy.title}
        message={confirmCopy.message}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={Boolean(statusLoading)}
        onConfirm={() => performTransition(confirmNextStatus)}
        onCancel={() => setConfirmNextStatus(null)}
      />
    </div>
  );
}
