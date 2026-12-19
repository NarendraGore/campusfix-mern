import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Ticket from '../src/models/Ticket.js';
import { TICKET_STATUS, TICKET_STATUSES } from '../src/utils/constants.js';
import {
  ALLOWED_TRANSITIONS,
  assertTransition,
} from '../src/services/ticketStatus.service.js';
import { clearTestDB, connectTestDB, disconnectTestDB } from './helpers/db.js';
import { app, authHeader, createTicket, createUser, request } from './helpers/factories.js';

const adminActor = { _id: 'admin-1', role: 'admin' };
const ownerActor = { _id: 'owner-1', role: 'resident' };
const otherActor = { _id: 'other-1', role: 'resident' };

beforeAll(connectTestDB);
afterAll(disconnectTestDB);
beforeEach(clearTestDB);

describe('Ticket status transition rules (pure function)', () => {
  it('allows an admin to perform every transition in the transition table', () => {
    for (const [from, toStatuses] of Object.entries(ALLOWED_TRANSITIONS)) {
      for (const to of toStatuses) {
        const ticket = { status: from, createdBy: ownerActor._id };
        expect(() => assertTransition(ticket, to, adminActor)).not.toThrow();
      }
    }
  });

  it('rejects every transition not present in the table with 400', () => {
    for (const from of TICKET_STATUSES) {
      for (const to of TICKET_STATUSES) {
        const isAllowed = (ALLOWED_TRANSITIONS[from] || []).includes(to);
        if (isAllowed) continue;

        const ticket = { status: from, createdBy: ownerActor._id };
        expect(() => assertTransition(ticket, to, adminActor)).toThrowError(
          expect.objectContaining({ statusCode: 400 })
        );
      }
    }
  });

  it('allows only the owner resident to confirm or reopen a Resolved ticket', () => {
    expect(() =>
      assertTransition({ status: TICKET_STATUS.RESOLVED, createdBy: ownerActor._id }, 'Closed', ownerActor)
    ).not.toThrow();
    expect(() =>
      assertTransition(
        { status: TICKET_STATUS.RESOLVED, createdBy: ownerActor._id },
        'In Progress',
        ownerActor
      )
    ).not.toThrow();
  });

  it('rejects a non-owner resident on owner-allowed transitions with 403', () => {
    expect(() =>
      assertTransition({ status: TICKET_STATUS.RESOLVED, createdBy: ownerActor._id }, 'Closed', otherActor)
    ).toThrowError(expect.objectContaining({ statusCode: 403 }));
    expect(() =>
      assertTransition(
        { status: TICKET_STATUS.RESOLVED, createdBy: ownerActor._id },
        'In Progress',
        otherActor
      )
    ).toThrowError(expect.objectContaining({ statusCode: 403 }));
  });

  it('rejects residents attempting admin-only transitions with 403', () => {
    const adminOnly = [
      [TICKET_STATUS.OPEN, TICKET_STATUS.IN_PROGRESS],
      [TICKET_STATUS.IN_PROGRESS, TICKET_STATUS.RESOLVED],
      [TICKET_STATUS.CLOSED, TICKET_STATUS.OPEN],
    ];

    for (const [from, to] of adminOnly) {
      expect(() =>
        assertTransition({ status: from, createdBy: ownerActor._id }, to, ownerActor)
      ).toThrowError(expect.objectContaining({ statusCode: 403 }));
    }
  });

  it('allows ownerActor to be matched when createdBy is populated', () => {
    const ticket = { status: TICKET_STATUS.RESOLVED, createdBy: { _id: ownerActor._id } };
    expect(() => assertTransition(ticket, 'Closed', ownerActor)).not.toThrow();
  });
});

describe('Ticket status API', () => {
  it('runs the admin path Open -> In Progress -> Resolved and sets resolvedAt', async () => {
    const resident = await createUser();
    const admin = await createUser({ role: 'admin' });
    const ticket = await createTicket(resident.user);

    const started = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(admin.token))
      .send({ status: 'In Progress' });
    expect(started.status).toBe(200);
    expect(started.body.data.status).toBe('In Progress');
    expect(started.body.data.resolvedAt).toBeNull();

    const resolved = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(admin.token))
      .send({ status: 'Resolved' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('Resolved');
    expect(resolved.body.data.resolvedAt).toEqual(expect.any(String));

    const saved = await Ticket.findById(ticket._id);
    expect(saved.status).toBe('Resolved');
    expect(saved.resolvedAt).toBeInstanceOf(Date);
  });

  it('lets the owner resident close a Resolved ticket and keeps resolvedAt', async () => {
    const owner = await createUser();
    const admin = await createUser({ role: 'admin' });
    const resolvedAt = new Date('2026-01-10T10:00:00.000Z');
    const ticket = await createTicket(owner.user, { status: 'Resolved', resolvedAt });

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(owner.token))
      .send({ status: 'Closed' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Closed');
    expect(res.body.data.resolvedAt).toBe(resolvedAt.toISOString());

    const saved = await Ticket.findById(ticket._id);
    expect(saved.status).toBe('Closed');
    expect(saved.resolvedAt).toEqual(resolvedAt);
    expect(admin.user.role).toBe('admin');
  });

  it('lets the owner reopen Resolved -> In Progress and clears resolvedAt', async () => {
    const owner = await createUser();
    const ticket = await createTicket(owner.user, {
      status: 'Resolved',
      resolvedAt: new Date(),
    });

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(owner.token))
      .send({ status: 'In Progress' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('In Progress');
    expect(res.body.data.resolvedAt).toBeNull();

    const saved = await Ticket.findById(ticket._id);
    expect(saved.resolvedAt).toBeNull();
  });

  it('lets an admin reopen Closed -> Open and clears resolvedAt', async () => {
    const owner = await createUser();
    const admin = await createUser({ role: 'admin' });
    const ticket = await createTicket(owner.user, {
      status: 'Closed',
      resolvedAt: new Date(),
    });

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(admin.token))
      .send({ status: 'Open' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Open');
    expect(res.body.data.resolvedAt).toBeNull();

    const saved = await Ticket.findById(ticket._id);
    expect(saved.status).toBe('Open');
    expect(saved.resolvedAt).toBeNull();
  });

  it('blocks a non-owner resident from a Resolved ticket and leaves DB unchanged', async () => {
    const owner = await createUser();
    const other = await createUser();
    const ticket = await createTicket(owner.user, { status: 'Resolved', resolvedAt: new Date() });

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(other.token))
      .send({ status: 'Closed' });

    expect(res.status).toBe(403);
    const saved = await Ticket.findById(ticket._id);
    expect(saved.status).toBe('Resolved');
  });

  it('rejects resident admin-only transitions, invalid transitions, and unknown statuses', async () => {
    const resident = await createUser();

    const openTicket = await createTicket(resident.user, { status: 'Open' });
    const selfStart = await request(app)
      .patch(`/api/tickets/${openTicket._id}/status`)
      .set(authHeader(resident.token))
      .send({ status: 'In Progress' });
    expect(selfStart.status).toBe(403);

    const skipToResolved = await request(app)
      .patch(`/api/tickets/${openTicket._id}/status`)
      .set(authHeader(resident.token))
      .send({ status: 'Resolved' });
    expect(skipToResolved.status).toBe(400);
    expect(skipToResolved.body.message).toBe('Cannot change status from Open to Resolved');

    const unknown = await request(app)
      .patch(`/api/tickets/${openTicket._id}/status`)
      .set(authHeader(resident.token))
      .send({ status: 'Done' });
    expect(unknown.status).toBe(400);

    const saved = await Ticket.findById(openTicket._id);
    expect(saved.status).toBe('Open');
  });

  it('blocks residents from all admin-only transitions via the API without changing the DB', async () => {
    const resident = await createUser();
    const adminOnlyCases = [
      ['Open', 'In Progress'],
      ['In Progress', 'Resolved'],
      ['Closed', 'Open'],
    ];

    for (const [from, to] of adminOnlyCases) {
      const ticket = await createTicket(resident.user, { status: from });
      const res = await request(app)
        .patch(`/api/tickets/${ticket._id}/status`)
        .set(authHeader(resident.token))
        .send({ status: to });

      expect(res.status).toBe(403);
      const saved = await Ticket.findById(ticket._id);
      expect(saved.status).toBe(from);
    }
  });

  it('returns 400 for a malformed ticket id on status update', async () => {
    const resident = await createUser();
    const res = await request(app)
      .patch('/api/tickets/not-an-object-id/status')
      .set(authHeader(resident.token))
      .send({ status: 'In Progress' });

    expect(res.status).toBe(400);
  });

  it('returns 404 when updating a missing ticket', async () => {
    const admin = await createUser({ role: 'admin' });
    const resident = await createUser();
    const ticket = await createTicket(resident.user);
    await Ticket.deleteOne({ _id: ticket._id });

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set(authHeader(admin.token))
      .send({ status: 'In Progress' });

    expect(res.status).toBe(404);
  });
});

describe('Ticket assignment API', () => {
  it('lets an admin assign and clear a staff name', async () => {
    const resident = await createUser();
    const admin = await createUser({ role: 'admin' });
    const ticket = await createTicket(resident.user);

    const assigned = await request(app)
      .patch(`/api/tickets/${ticket._id}/assign`)
      .set(authHeader(admin.token))
      .send({ assignedTo: '  Ramesh - Electrician  ' });
    expect(assigned.status).toBe(200);
    expect(assigned.body.data.assignedTo).toBe('Ramesh - Electrician');

    const cleared = await request(app)
      .patch(`/api/tickets/${ticket._id}/assign`)
      .set(authHeader(admin.token))
      .send({ assignedTo: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.assignedTo).toBeNull();
  });

  it('lets an admin assign a Resolved ticket because only Closed tickets are locked', async () => {
    const resident = await createUser();
    const admin = await createUser({ role: 'admin' });
    const ticket = await createTicket(resident.user, { status: 'Resolved' });

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}/assign`)
      .set(authHeader(admin.token))
      .send({ assignedTo: 'Ramesh - Electrician' });

    expect(res.status).toBe(200);
    expect(res.body.data.assignedTo).toBe('Ramesh - Electrician');
    const saved = await Ticket.findById(ticket._id);
    expect(saved.assignedTo).toBe('Ramesh - Electrician');
  });

  it('blocks residents, invalid names, and closed tickets', async () => {
    const resident = await createUser();
    const admin = await createUser({ role: 'admin' });
    const openTicket = await createTicket(resident.user);
    const closedTicket = await createTicket(resident.user, { status: 'Closed' });

    const residentAttempt = await request(app)
      .patch(`/api/tickets/${openTicket._id}/assign`)
      .set(authHeader(resident.token))
      .send({ assignedTo: 'Ramesh' });
    expect(residentAttempt.status).toBe(403);

    const invalidName = await request(app)
      .patch(`/api/tickets/${openTicket._id}/assign`)
      .set(authHeader(admin.token))
      .send({ assignedTo: 'R' });
    expect(invalidName.status).toBe(400);

    const closedAttempt = await request(app)
      .patch(`/api/tickets/${closedTicket._id}/assign`)
      .set(authHeader(admin.token))
      .send({ assignedTo: 'Ramesh' });
    expect(closedAttempt.status).toBe(400);

    const saved = await Ticket.findById(openTicket._id);
    expect(saved.assignedTo).toBeNull();
  });
});
