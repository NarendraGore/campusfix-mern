import {
  ALLOWED_NEXT_STATUSES,
  RESIDENT_ALLOWED_TRANSITIONS,
} from './constants.js';

export function getAvailableTransitions(ticket, user) {
  if (!ticket || !user) return [];

  const isAdmin = user.role === 'admin';
  const creatorRef = ticket.createdBy;
  const creatorId = creatorRef?.id || creatorRef?._id || creatorRef;
  const isOwner = creatorId?.toString() === user.id?.toString();

  if (isAdmin) {
    return ALLOWED_NEXT_STATUSES[ticket.status] || [];
  }

  if (!isOwner) return [];

  return (ALLOWED_NEXT_STATUSES[ticket.status] || []).filter((nextStatus) =>
    RESIDENT_ALLOWED_TRANSITIONS.has(`${ticket.status}->${nextStatus}`)
  );
}
