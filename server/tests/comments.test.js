import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Comment from '../src/models/Comment.js';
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

describe('Comments API', () => {
  it('lets the ticket owner add a comment with a populated author', async () => {
    const owner = await createUser({ name: 'Rohan Mehta' });
    const ticket = await createTicket(owner.user);

    const res = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(owner.token))
      .send({ message: '  The fan also makes noise at low speed.  ' });

    expect(res.status).toBe(201);
    expect(res.body.data.message).toBe('The fan also makes noise at low speed.');
    expect(res.body.data.author).toMatchObject({ name: 'Rohan Mehta', role: 'resident' });
    expect(res.body.data.ticket).toBe(ticket._id.toString());

    const saved = await Comment.findById(res.body.data.id);
    expect(saved).not.toBeNull();
    expect(saved.author.toString()).toBe(owner.user._id.toString());
  });

  it('lets an admin comment on any ticket', async () => {
    const owner = await createUser();
    const admin = await createUser({ name: 'Campus Admin', role: 'admin' });
    const ticket = await createTicket(owner.user);

    const res = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(admin.token))
      .send({ message: 'Electrician assigned for tomorrow.' });

    expect(res.status).toBe(201);
    expect(res.body.data.author).toMatchObject({ name: 'Campus Admin', role: 'admin' });
  });

  it('blocks another resident from commenting and saves nothing', async () => {
    const owner = await createUser();
    const other = await createUser();
    const ticket = await createTicket(owner.user);

    const res = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(other.token))
      .send({ message: 'I should not be able to post this.' });

    expect(res.status).toBe(403);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it('rejects empty, whitespace-only, and too-long messages with 400', async () => {
    const owner = await createUser();
    const ticket = await createTicket(owner.user);

    const empty = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(owner.token))
      .send({ message: '   ' });
    const tooLong = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(owner.token))
      .send({ message: 'a'.repeat(501) });

    expect(empty.status).toBe(400);
    expect(tooLong.status).toBe(400);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it('allows the owner and an admin to comment on Resolved and Closed tickets', async () => {
    const owner = await createUser();
    const admin = await createUser({ role: 'admin' });

    for (const status of ['Resolved', 'Closed']) {
      const ticket = await createTicket(owner.user, { status });
      const ownerRes = await request(app)
        .post(`/api/tickets/${ticket._id}/comments`)
        .set(authHeader(owner.token))
        .send({ message: `Owner update on ${status}` });
      const adminRes = await request(app)
        .post(`/api/tickets/${ticket._id}/comments`)
        .set(authHeader(admin.token))
        .send({ message: `Admin update on ${status}` });

      expect(ownerRes.status).toBe(201);
      expect(adminRes.status).toBe(201);
      expect(await Comment.countDocuments({ ticket: ticket._id })).toBe(2);
    }
  });

  it('returns 400 for a malformed ticket id on comment creation', async () => {
    const owner = await createUser();
    const res = await request(app)
      .post('/api/tickets/not-an-object-id/comments')
      .set(authHeader(owner.token))
      .send({ message: 'Hello there' });

    expect(res.status).toBe(400);
  });

  it('returns 404 when commenting on a missing ticket', async () => {
    const owner = await createUser();
    const ticket = await createTicket(owner.user);
    await Ticket.deleteOne({ _id: ticket._id });

    const res = await request(app)
      .post(`/api/tickets/${ticket._id}/comments`)
      .set(authHeader(owner.token))
      .send({ message: 'Still there?' });

    expect(res.status).toBe(404);
  });

  it('returns comments oldest first with populated authors in ticket detail', async () => {
    const owner = await createUser({ name: 'Rohan' });
    const admin = await createUser({ name: 'Admin', role: 'admin' });
    const ticket = await createTicket(owner.user);

    await createComment(ticket, owner.user, 'First comment');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await createComment(ticket, admin.user, 'Second comment');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await createComment(ticket, owner.user, 'Third comment');

    const res = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set(authHeader(owner.token));

    expect(res.status).toBe(200);
    const messages = res.body.data.comments.map((comment) => comment.message);
    expect(messages).toEqual(['First comment', 'Second comment', 'Third comment']);
    expect(res.body.data.comments[1].author).toMatchObject({ name: 'Admin', role: 'admin' });
  });
});
