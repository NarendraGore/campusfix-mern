import Comment from '../models/Comment.js';
import Ticket from '../models/Ticket.js';
import { ApiError } from '../utils/ApiError.js';
import { canAccessTicket } from './ticketStatus.service.js';

export async function addComment(ticketId, user, message) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  if (!canAccessTicket(ticket, user)) {
    throw new ApiError(403, 'You do not have permission to comment on this ticket');
  }

  const comment = await Comment.create({
    ticket: ticket._id,
    author: user._id,
    message,
  });

  await comment.populate('author', 'name role');
  return comment;
}
