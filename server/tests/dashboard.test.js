import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearTestDB, connectTestDB, disconnectTestDB } from './helpers/db.js';
import { app, authHeader, createTicket, createUser, request } from './helpers/factories.js';

beforeAll(connectTestDB);
afterAll(disconnectTestDB);
beforeEach(clearTestDB);

describe('Dashboard stats API', () => {
  it('returns zero-valued keys and an empty list for a new resident', async () => {
    const resident = await createUser();

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(resident.token));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 0,
      byStatus: { Open: 0, 'In Progress': 0, Resolved: 0, Closed: 0 },
      byCategory: {
        Electrical: 0,
        Plumbing: 0,
        Carpentry: 0,
        Internet: 0,
        Cleaning: 0,
        Other: 0,
      },
      byPriority: { Low: 0, Medium: 0, High: 0 },
      unassignedOpen: 0,
      recentTickets: [],
    });
  });

  it('scopes resident stats to their own tickets', async () => {
    const rohan = await createUser({ name: 'Rohan' });
    const sneha = await createUser({ name: 'Sneha' });

    await createTicket(rohan.user, {
      title: 'Rohan open unassigned',
      status: 'Open',
      category: 'Electrical',
      priority: 'High',
    });
    await createTicket(rohan.user, {
      title: 'Rohan open assigned',
      status: 'Open',
      category: 'Electrical',
      priority: 'Medium',
      assignedTo: 'Ramesh',
    });
    await createTicket(rohan.user, {
      title: 'Rohan resolved',
      status: 'Resolved',
      category: 'Plumbing',
      priority: 'Low',
      resolvedAt: new Date(),
    });
    await createTicket(sneha.user, { title: 'Sneha one', status: 'Open' });
    await createTicket(sneha.user, { title: 'Sneha two', status: 'Closed' });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(rohan.token));

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      total: 3,
      byStatus: { Open: 2, 'In Progress': 0, Resolved: 1, Closed: 0 },
      byCategory: {
        Electrical: 2,
        Plumbing: 1,
        Carpentry: 0,
        Internet: 0,
        Cleaning: 0,
        Other: 0,
      },
      byPriority: { Low: 1, Medium: 1, High: 1 },
      unassignedOpen: 1,
    });
    expect(res.body.data.recentTickets).toHaveLength(3);
    expect(res.body.data.recentTickets.every((ticket) => ticket.createdBy.name === 'Rohan')).toBe(
      true
    );
  });

  it('returns campus-wide stats for an admin with at most five recent tickets', async () => {
    const rohan = await createUser({ name: 'Rohan' });
    const sneha = await createUser({ name: 'Sneha' });
    const admin = await createUser({ name: 'Admin', role: 'admin' });

    await createTicket(rohan.user, { title: 'Ticket one', status: 'Open' });
    await createTicket(rohan.user, { title: 'Ticket two', status: 'Open', assignedTo: 'Ramesh' });
    await createTicket(sneha.user, { title: 'Ticket three', status: 'In Progress' });
    await createTicket(sneha.user, { title: 'Ticket four', status: 'Resolved' });
    await createTicket(rohan.user, { title: 'Ticket five', status: 'Closed' });
    await createTicket(sneha.user, { title: 'Ticket six', status: 'Open' });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(6);
    expect(res.body.data.byStatus).toEqual({
      Open: 3,
      'In Progress': 1,
      Resolved: 1,
      Closed: 1,
    });
    expect(res.body.data.unassignedOpen).toBe(2);
    expect(res.body.data.recentTickets).toHaveLength(5);
    expect(res.body.data.recentTickets[0].title).toBe('Ticket six');
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
  });
});
