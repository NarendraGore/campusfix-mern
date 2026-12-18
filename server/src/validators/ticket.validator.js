import { z } from 'zod';
import {
  PAGINATION,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../utils/constants.js';

export const createTicketSchema = z.object({
  title: z
    .string({ error: 'Title is required' })
    .trim()
    .min(5, 'Title must be at least 5 characters')
    .max(100, 'Title cannot exceed 100 characters'),
  description: z
    .string({ error: 'Description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(1000, 'Description cannot exceed 1000 characters'),
  category: z.enum(TICKET_CATEGORIES, { error: 'Invalid category' }),
  priority: z.enum(TICKET_PRIORITIES, { error: 'Invalid priority' }).optional().default('Medium'),
  hostelBlock: z
    .string({ error: 'Hostel block is required' })
    .trim()
    .min(2, 'Hostel block must be at least 2 characters')
    .max(30, 'Hostel block cannot exceed 30 characters'),
  roomNumber: z
    .string({ error: 'Room number is required' })
    .trim()
    .min(1, 'Room number is required')
    .max(10, 'Room number cannot exceed 10 characters'),
});

export const listTicketsQuerySchema = z.object({
  status: z.enum(TICKET_STATUSES, { error: 'Invalid status' }).optional(),
  category: z.enum(TICKET_CATEGORIES, { error: 'Invalid category' }).optional(),
  priority: z.enum(TICKET_PRIORITIES, { error: 'Invalid priority' }).optional(),
  q: z.string().trim().max(100, 'Search query cannot exceed 100 characters').optional(),
  page: z.coerce
    .number({ error: 'Page must be a number' })
    .int('Page must be an integer')
    .min(1, 'Page must be at least 1')
    .default(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number({ error: 'Limit must be a number' })
    .int('Limit must be an integer')
    .min(1, 'Limit must be at least 1')
    .max(PAGINATION.MAX_LIMIT, `Limit cannot exceed ${PAGINATION.MAX_LIMIT}`)
    .default(PAGINATION.DEFAULT_LIMIT),
});

export const updateStatusSchema = z.object({
  status: z.enum(TICKET_STATUSES, { error: 'Invalid status' }),
});

export const assignTicketSchema = z.object({
  assignedTo: z.union(
    [
      z
        .string({ error: 'Assigned staff name is required' })
        .trim()
        .min(2, 'Assigned staff name must be at least 2 characters')
        .max(50, 'Assigned staff name cannot exceed 50 characters'),
      z.null(),
    ],
    { error: 'assignedTo must be a staff name or null' }
  ),
});
