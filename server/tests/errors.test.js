import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clearTestDB, connectTestDB, disconnectTestDB } from './helpers/db.js';
import { app, request } from './helpers/factories.js';

beforeAll(async () => {
  await connectTestDB();
  await clearTestDB();
});
afterAll(disconnectTestDB);

describe('Health, 404, and error handling', () => {
  it('returns 200 from /api/health when the database is connected', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({ status: 'ok', db: 'connected' });
    expect(res.body.data.uptime).toEqual(expect.any(Number));
  });

  it('returns a JSON 404 envelope for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found: GET /api/does-not-exist',
    });
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ success: false, message: 'Malformed JSON body' });
  });

  it('returns 413 for request bodies larger than 10kb', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A'.repeat(12000),
        email: 'large@example.com',
        password: 'Passw0rd1',
      });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ success: false, message: 'Request body too large' });
  });

  it('returns validation details as a JSON envelope with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors).toEqual({
      name: expect.any(String),
      email: expect.any(String),
      password: expect.any(String),
    });
  });
});
