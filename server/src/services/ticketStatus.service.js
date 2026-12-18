import { ApiError } from '../utils/ApiError.js';
import { TICKET_STATUS } from '../utils/constants.js';

export const ALLOWED_TRANSITIONS = {
  [TICKET_STATUS.OPEN]: [TICKET_STATUS.IN_PROGRESS],
  [TICKET_STATUS.IN_PROGRESS]: [TICKET_STATUS.RESOLVED],
  [TICKET_STATUS.RESOLVED]: [TICKET_STATUS.CLOSED, TICKET_STATUS.IN_PROGRESS],
  [TICKET_STATUS.CLOSED]: [TICKET_STATUS.OPEN],
};

export const ADMIN_ONLY_TRANSITIONS = new Set([
  `${TICKET_STATUS.OPEN}->${TICKET_STATUS.IN_PROGRESS}`,
  `${TICKET_STATUS.IN_PROGRESS}->${TICKET_STATUS.RESOLVED}`,
  `${TICKET_STATUS.CLOSED}->${TICKET_STATUS.OPEN}`,
]);

export function getTicketOwnerId(ticket) {
  return (ticket.createdBy?._id ?? ticket.createdBy)?.toString();
}

export function isTicketOwner(ticket, user) {
  return getTicketOwnerId(ticket) === user._id.toString();
}

export function canAccessTicket(ticket, user) {
  return user.role === 'admin' || isTicketOwner(ticket, user);
}

export function assertTransition(ticket, nextStatus, user) {
  const currentStatus = ticket.status;
  const allowedNextStatuses = ALLOWED_TRANSITIONS[currentStatus] || [];

  if (nextStatus === currentStatus || !allowedNextStatuses.includes(nextStatus)) {
    throw new ApiError(400, `Cannot change status from ${currentStatus} to ${nextStatus}`);
  }

  const transitionKey = `${currentStatus}->${nextStatus}`;

  if (ADMIN_ONLY_TRANSITIONS.has(transitionKey)) {
    if (user.role !== 'admin') {
      throw new ApiError(403, 'Only an admin can perform this status change');
    }
    return;
  }

  const isAdmin = user.role === 'admin';
  const isOwner = isTicketOwner(ticket, user);

  if (!isAdmin && !isOwner) {
    throw new ApiError(403, 'You do not have permission to change this ticket status');
  }
}
