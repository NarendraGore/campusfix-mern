import Comment from '../models/Comment.js';
import Ticket from '../models/Ticket.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { ApiError } from '../utils/ApiError.js';
import { TICKET_STATUS } from '../utils/constants.js';
import {
  assertTransition,
  canAccessTicket,
} from './ticketStatus.service.js';

const CREATOR_FIELDS = 'name email';
const AUTHOR_FIELDS = 'name role';

export function buildScopeFilter(user) {
  return user.role === 'admin' ? {} : { createdBy: user._id };
}

export async function listTickets(user, filters) {
  const query = buildScopeFilter(user);
  const { status, category, priority, q, page, limit } = filters;

  if (status) query.status = status;
  if (category) query.category = category;
  if (priority) query.priority = priority;

  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    query.$or = [{ title: pattern }, { description: pattern }];
  }

  const skip = (page - 1) * limit;

  const [tickets, total] = await Promise.all([
    Ticket.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', CREATOR_FIELDS),
    Ticket.countDocuments(query),
  ]);

  return {
    tickets,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function createTicket(user, data) {
  const ticket = await Ticket.create({
    ...data,
    createdBy: user._id,
    status: TICKET_STATUS.OPEN,
    assignedTo: null,
    resolvedAt: null,
  });

  await ticket.populate('createdBy', CREATOR_FIELDS);
  return ticket;
}

export async function getTicketWithComments(ticketId, user) {
  const ticket = await Ticket.findById(ticketId).populate('createdBy', CREATOR_FIELDS);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  if (!canAccessTicket(ticket, user)) {
    throw new ApiError(403, 'You do not have permission to view this ticket');
  }

  const comments = await Comment.find({ ticket: ticket._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate('author', AUTHOR_FIELDS);

  return { ticket, comments };
}

export async function updateStatus(ticketId, nextStatus, user) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  if (!canAccessTicket(ticket, user)) {
    throw new ApiError(403, 'You do not have permission to update this ticket');
  }

  assertTransition(ticket, nextStatus, user);

  ticket.status = nextStatus;

  if (nextStatus === TICKET_STATUS.RESOLVED) {
    ticket.resolvedAt = new Date();
  } else if (
    nextStatus === TICKET_STATUS.IN_PROGRESS ||
    nextStatus === TICKET_STATUS.OPEN
  ) {
    ticket.resolvedAt = null;
  }

  await ticket.save();
  await ticket.populate('createdBy', CREATOR_FIELDS);
  return ticket;
}

export async function assignTicket(ticketId, assignedTo, user) {
  if (!user || user.role !== 'admin') {
    throw new ApiError(403, 'Only an admin can assign tickets');
  }

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  if (ticket.status === TICKET_STATUS.CLOSED) {
    throw new ApiError(400, 'Cannot assign a closed ticket');
  }

  ticket.assignedTo = assignedTo;
  await ticket.save();
  await ticket.populate('createdBy', CREATOR_FIELDS);
  return ticket;
}
