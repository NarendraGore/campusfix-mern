import { Router } from 'express';
import * as ticketController from '../controllers/ticket.controller.js';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import { createCommentSchema } from '../validators/comment.validator.js';
import {
  assignTicketSchema,
  createTicketSchema,
  listTicketsQuerySchema,
  updateStatusSchema,
} from '../validators/ticket.validator.js';

const router = Router();

router.use(auth);

router
  .route('/')
  .get(validate({ query: listTicketsQuerySchema }), ticketController.listTickets)
  .post(validate({ body: createTicketSchema }), ticketController.createTicket);

router.get('/:id', validate({ params: idParamSchema }), ticketController.getTicket);

router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateStatusSchema }),
  ticketController.updateStatus
);

router.patch(
  '/:id/assign',
  requireRole('admin'),
  validate({ params: idParamSchema, body: assignTicketSchema }),
  ticketController.assignTicket
);

router.post(
  '/:id/comments',
  validate({ params: idParamSchema, body: createCommentSchema }),
  ticketController.addComment
);

export default router;
