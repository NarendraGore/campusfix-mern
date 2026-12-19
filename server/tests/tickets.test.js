import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import Ticket from '../src/models/Ticket.js';
import { clearTestDB, connectTestDB, disconnectTestDB } from './helpers/db.js';
import {
  app,
  authHeader,
  createComment,
  createTicket,
  createUser,
  request,
} from './helpers/factories.js';

beforeAll(connectTestDB);
afterAll(disconnectTestDB);
beforeEach(clearTestDB);

const validTicketPayload = {
  title: 'Fix ceiling fan in room 204',
  description: 'The ceiling fan makes a loud noise and does not rotate properly.',
  category: 'Electrical',
  priority: 'High',
  hostelBlock: 'A Block',
  roomNumber: '204',
};

describe('Tickets API', () => {
  it('lets a resident create a ticket and forces server-owned fields', async () => {
    const resident = await createUser({ name: 'Rohan Mehta' });
    const admin = await createUser({ name: 'Campus Admin', role: 'admin' });

    const res = await request(app)
      .post('/api/tickets')
      .set(authHeader(resident.token))
      .send({
        ...validTicketPayload,
        createdBy: admin.user._id.toString(),
        status: 'Closed',
        assignedTo: 'Someone',
        resolvedAt: new Date().toISOString(),
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: validTicketPayload.title,
      status: 'Open',
      priority: 'High',
      assignedTo: null,
      resolvedAt: null,
    });
    expect(res.body.data.createdBy.name).toBe('Rohan Mehta');

    const saved = await Ticket.findById(res.body.data.id);
    expect(saved.createdBy.toString()).toBe(resident.user._id.toString());
    expect(saved.status).toBe('Open');
  });

  it('rejects invalid ticket input with 400 and stores nothing', async () => {
    const resident = await createUser();

    const res = await request(app)
      .post('/api/tickets')
      .set(authHeader(resident.token))
      .send({
        title: 'Fan',
        description: 'Too short',
        category: 'Nope',
        priority: 'Urgent',
        hostelBlock: '',
        roomNumber: '',
      });

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('title');
    expect(res.body.errors).toHaveProperty('description');
    expect(res.body.errors).toHaveProperty('category');
    expect(res.body.errors).toHaveProperty('priority');
    expect(await Ticket.countDocuments()).toBe(0);
  });

  it('requires authentication to list or create tickets', async () => {
    const list = await request(app).get('/api/tickets');
    const create = await request(app).post('/api/tickets').send(validTicketPayload);

    expect(list.status).toBe(401);
    expect(create.status).toBe(401);
  });

  it('scopes ticket lists by role: residents see own, admins see all', async () => {
    const rohan = await createUser({ name: 'Rohan' });
    const sneha = await createUser({ name: 'Sneha' });
    const admin = await createUser({ name: 'Admin', role: 'admin' });

    await createTicket(rohan.user, { title: 'Rohan ticket one' });
    await createTicket(rohan.user, { title: 'Rohan ticket two' });
    await createTicket(sneha.user, { title: 'Sneha ticket one' });

    const rohanList = await request(app).get('/api/tickets').set(authHeader(rohan.token));
    const snehaList = await request(app).get('/api/tickets').set(authHeader(sneha.token));
    const adminList = await request(app).get('/api/tickets').set(authHeader(admin.token));

    expect(rohanList.status).toBe(200);
    expect(rohanList.body.data).toHaveLength(2);
    expect(rohanList.body.data.every((ticket) => ticket.createdBy.name === 'Rohan')).toBe(true);

    expect(snehaList.body.data).toHaveLength(1);
    expect(snehaList.body.data[0].title).toBe('Sneha ticket one');

    expect(adminList.body.data).toHaveLength(3);
    expect(adminList.body.meta).toMatchObject({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  it('filters by status, category, and priority, including combined filters', async () => {
    const resident = await createUser();
    const admin = await createUser({ role: 'admin' });

    await createTicket(resident.user, {
      title: 'Open electrical high',
      status: 'Open',
      category: 'Electrical',
      priority: 'High',
    });
    await createTicket(resident.user, {
      title: 'Open plumbing low',
      status: 'Open',
      category: 'Plumbing',
      priority: 'Low',
    });
    await createTicket(resident.user, {
      title: 'Resolved electrical high',
      status: 'Resolved',
      category: 'Electrical',
      priority: 'High',
    });

    const open = await request(app)
      .get('/api/tickets?status=Open')
      .set(authHeader(admin.token));
    expect(open.body.data).toHaveLength(2);
    expect(open.body.meta.total).toBe(2);

    const electricalHigh = await request(app)
      .get('/api/tickets?category=Electrical&priority=High')
      .set(authHeader(admin.token));
    expect(electricalHigh.body.data).toHaveLength(2);

    const combined = await request(app)
      .get('/api/tickets?status=Open&category=Electrical&priority=High')
      .set(authHeader(admin.token));
    expect(combined.body.data).toHaveLength(1);
    expect(combined.body.data[0].title).toBe('Open electrical high');
  });

  it('searches title and description case-insensitively and escapes regex characters', async () => {
    const resident = await createUser();
    const admin = await createUser({ role: 'admin' });

    await createTicket(resident.user, {
      title: 'Fan (noisy) in room [204]',
      description: 'The fan makes a rattling sound at high speed.',
    });
    await createTicket(resident.user, {
      title: 'Leaking tap',
      description: 'Water drips continuously from the bathroom tap.',
    });

    const titleSearch = await request(app)
      .get('/api/tickets?q=NOISY')
      .set(authHeader(admin.token));
    expect(titleSearch.status).toBe(200);
    expect(titleSearch.body.data).toHaveLength(1);
    expect(titleSearch.body.data[0].title).toContain('noisy');

    const descriptionSearch = await request(app)
      .get('/api/tickets?q=rattling')
      .set(authHeader(admin.token));
    expect(descriptionSearch.body.data).toHaveLength(1);

    const regexCharacters = await request(app)
      .get('/api/tickets?q=%5B204%5D')
      .set(authHeader(admin.token));
    expect(regexCharacters.status).toBe(200);
    expect(regexCharacters.body.data).toHaveLength(1);

    const unmatchedRegex = await request(app)
      .get('/api/tickets?q=%28%5B')
      .set(authHeader(admin.token));
    expect(unmatchedRegex.status).toBe(200);
    expect(unmatchedRegex.body.data).toHaveLength(0);
  });

  it('paginates results with correct metadata', async () => {
    const resident = await createUser();
    for (let index = 1; index <= 3; index += 1) {
      await createTicket(resident.user, { title: `Ticket number ${index}` });
    }

    const pageOne = await request(app)
      .get('/api/tickets?page=1&limit=2')
      .set(authHeader(resident.token));
    const pageTwo = await request(app)
      .get('/api/tickets?page=2&limit=2')
      .set(authHeader(resident.token));

    expect(pageOne.status).toBe(200);
    expect(pageOne.body.data).toHaveLength(2);
    expect(pageOne.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });

    expect(pageTwo.body.data).toHaveLength(1);
    expect(pageTwo.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('rejects invalid list query parameters with 400', async () => {
    const resident = await createUser();

    const badStatus = await request(app)
      .get('/api/tickets?status=Bogus')
      .set(authHeader(resident.token));
    const badLimit = await request(app)
      .get('/api/tickets?limit=100')
      .set(authHeader(resident.token));
    const badPage = await request(app)
      .get('/api/tickets?page=0')
      .set(authHeader(resident.token));

    expect(badStatus.status).toBe(400);
    expect(badLimit.status).toBe(400);
    expect(badPage.status).toBe(400);
  });

  it('allows owner and admin to view detail, but blocks another resident with 403', async () => {
    const owner = await createUser();
    const otherResident = await createUser();
    const admin = await createUser({ role: 'admin' });
    const ticket = await createTicket(owner.user);
    await createComment(ticket, owner.user, 'First comment');

    const ownerView = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(owner.token));
    const adminView = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(admin.token));
    const otherView = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(otherResident.token));

    expect(ownerView.status).toBe(200);
    expect(ownerView.body.data.ticket.id).toBe(ticket._id.toString());
    expect(ownerView.body.data.comments).toHaveLength(1);

    expect(adminView.status).toBe(200);
    expect(adminView.body.data.ticket.id).toBe(ticket._id.toString());

    expect(otherView.status).toBe(403);
    expect(otherView.body.data).toBeUndefined();
  });

  it('returns 404 for a missing ticket and 400 for a malformed id', async () => {
    const resident = await createUser();
    const ticket = await createTicket(resident.user);
    await Ticket.deleteOne({ _id: ticket._id });

    const missing = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(resident.token));
    const malformed = await request(app)
      .get('/api/tickets/not-an-object-id')
      .set(authHeader(resident.token));

    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
    expect(malformed.body.message).toBe('Validation failed');
  });

  it('ignores a forged role claim in the token and scopes by the database user', async () => {
    const resident = await createUser({ name: 'Rohan' });
    const other = await createUser({ name: 'Sneha' });
    await createTicket(resident.user, { title: 'Rohan own ticket' });
    await createTicket(other.user, { title: 'Sneha private ticket' });

    const forgedToken = jwt.sign(
      { sub: resident.user._id.toString(), role: 'admin' },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const list = await request(app).get('/api/tickets').set(authHeader(forgedToken));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].title).toBe('Rohan own ticket');

    const assign = await request(app)
      .patch(`/api/tickets/${list.body.data[0].id}/assign`)
      .set(authHeader(forgedToken))
      .send({ assignedTo: 'Ramesh' });
    expect(assign.status).toBe(403);
  });
});
