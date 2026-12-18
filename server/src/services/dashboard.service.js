import Ticket from '../models/Ticket.js';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUS,
  TICKET_STATUSES,
} from '../utils/constants.js';
import { buildScopeFilter } from './ticket.service.js';

function toZeroMap(keys, rows) {
  const result = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const row of rows) {
    if (row._id in result) {
      result[row._id] = row.count;
    }
  }
  return result;
}

export async function getStats(user) {
  const scope = buildScopeFilter(user);

  const [statusRows, categoryRows, priorityRows, recentTickets, unassignedOpen] =
    await Promise.all([
      Ticket.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Ticket.aggregate([
        { $match: scope },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: scope },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.find(scope)
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .populate('createdBy', 'name email'),
      Ticket.countDocuments({
        ...scope,
        status: TICKET_STATUS.OPEN,
        assignedTo: null,
      }),
    ]);

  const byStatus = toZeroMap(TICKET_STATUSES, statusRows);
  const byCategory = toZeroMap(TICKET_CATEGORIES, categoryRows);
  const byPriority = toZeroMap(TICKET_PRIORITIES, priorityRows);

  return {
    total: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
    byStatus,
    byCategory,
    byPriority,
    unassignedOpen,
    recentTickets,
  };
}
