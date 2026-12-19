import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import User from '../src/models/User.js';
import { clearTestDB, connectTestDB, disconnectTestDB } from './helpers/db.js';
import { app, authHeader, createUser, request } from './helpers/factories.js';

beforeAll(connectTestDB);
afterAll(disconnectTestDB);
beforeEach(clearTestDB);

const validRegistration = {
  name: 'Rohan Mehta',
  email: 'rohan@example.com',
  password: 'Passw0rd1',
};

describe('Auth API', () => {
  it('registers a resident and returns a token without passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send(validRegistration);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({
      name: 'Rohan Mehta',
      email: 'rohan@example.com',
      role: 'resident',
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();

    const saved = await User.findOne({ email: 'rohan@example.com' }).select('+passwordHash');
    expect(saved).not.toBeNull();
    expect(saved.passwordHash).not.toBe(validRegistration.password);
  });

  it('forces role to resident even when the payload asks for admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('resident');

    const saved = await User.findOne({ email: 'rohan@example.com' });
    expect(saved.role).toBe('resident');
  });

  it('normalizes email and rejects duplicate email case-insensitively with 409', async () => {
    const first = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration, email: '  Rohan@Example.com ' });
    expect(first.status).toBe(201);
    expect(first.body.data.user.email).toBe('rohan@example.com');

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration, email: 'ROHAN@example.com' });
    expect(duplicate.status).toBe(409);

    expect(await User.countDocuments()).toBe(1);
  });

  it('returns 400 with field errors for invalid registration input', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'R', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors).toHaveProperty('name');
    expect(res.body.errors).toHaveProperty('email');
    expect(res.body.errors).toHaveProperty('password');
    expect(await User.countDocuments()).toBe(0);
  });

  it('logs in with valid credentials', async () => {
    await createUser({ email: 'login@example.com', password: 'Passw0rd1' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'LOGIN@example.com', password: 'Passw0rd1' });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe('login@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('returns the same 401 message for wrong password and unknown email', async () => {
    await createUser({ email: 'known@example.com', password: 'Passw0rd1' });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'known@example.com', password: 'WrongPass1' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: 'Passw0rd1' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password');
    expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
  });

  it('returns the current user for a valid token', async () => {
    const { user, token } = await createUser({ email: 'me@example.com' });

    const res = await request(app).get('/api/auth/me').set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      id: user._id.toString(),
      email: 'me@example.com',
      role: 'resident',
    });
  });

  it('rejects missing, malformed, invalid, and expired tokens with 401', async () => {
    const { user } = await createUser();

    const missing = await request(app).get('/api/auth/me');
    const malformed = await request(app).get('/api/auth/me').set('Authorization', 'Token abc');
    const invalid = await request(app)
      .get('/api/auth/me')
      .set(authHeader('not-a-jwt'));
    const expired = await request(app)
      .get('/api/auth/me')
      .set(
        authHeader(jwt.sign({ sub: user._id.toString() }, env.JWT_SECRET, { expiresIn: '-1s' }))
      );

    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
    expect(invalid.status).toBe(401);
    expect(expired.status).toBe(401);
    expect(expired.body.message).toBe('Session expired, please log in again');
  });

  it('rejects a token whose user no longer exists', async () => {
    const { user, token } = await createUser();
    await User.deleteOne({ _id: user._id });

    const res = await request(app).get('/api/auth/me').set(authHeader(token));

    expect(res.status).toBe(401);
  });

  it('enforces password letter and number rules without requiring uppercase', async () => {
    const noNumber = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration, email: 'nonumber@example.com', password: 'onlyletters' });
    expect(noNumber.status).toBe(400);
    expect(noNumber.body.errors).toHaveProperty('password');

    const lowercaseOnly = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration, email: 'lowercase@example.com', password: 'lowercase1' });
    expect(lowercaseOnly.status).toBe(201);
    expect(lowercaseOnly.body.data.user.email).toBe('lowercase@example.com');
  });

  it('rate-limits repeated auth attempts with 429 outside the test environment', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    try {
      for (let attempt = 1; attempt <= 20; attempt += 1) {
        const res = await request(app)
          .post('/api/auth/login')
          .send({ email: 'nobody@example.com', password: 'WrongPass1' });
        expect(res.status).toBe(401);
      }

      const limited = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'WrongPass1' });

      expect(limited.status).toBe(429);
      expect(limited.body).toEqual({
        success: false,
        message: 'Too many authentication attempts. Please try again later.',
      });
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });
});
