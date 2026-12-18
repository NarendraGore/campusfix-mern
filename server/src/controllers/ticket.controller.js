import * as commentService from '../services/comment.service.js';
import * as ticketService from '../services/ticket.service.js';

export async function listTickets(req, res) {
  const { tickets, meta } = await ticketService.listTickets(req.user, req.validated.query);
  res.status(200).json({ success: true, data: tickets, meta });
}

export async function createTicket(req, res) {
  const ticket = await ticketService.createTicket(req.user, req.validated.body);
  res.status(201).json({ success: true, data: ticket });
}

export async function getTicket(req, res) {
  const data = await ticketService.getTicketWithComments(req.validated.params.id, req.user);
  res.status(200).json({ success: true, data });
}

export async function updateStatus(req, res) {
  const ticket = await ticketService.updateStatus(
    req.validated.params.id,
    req.validated.body.status,
    req.user
  );
  res.status(200).json({ success: true, data: ticket });
}

export async function assignTicket(req, res) {
  const ticket = await ticketService.assignTicket(
    req.validated.params.id,
    req.validated.body.assignedTo,
    req.user
  );
  res.status(200).json({ success: true, data: ticket });
}

export async function addComment(req, res) {
  const comment = await commentService.addComment(
    req.validated.params.id,
    req.user,
    req.validated.body.message
  );
  res.status(201).json({ success: true, data: comment });
}
