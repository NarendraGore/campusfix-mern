import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app.js';
import { env } from '../../src/config/env.js';
import Comment from '../../src/models/Comment.js';
import Ticket from '../../src/models/Ticket.js';
import User from '../../src/models/User.js';

let sequence = 0;

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.JWT_SECRET, { expiresIn: '1h' });
}

export async function createUser(overrides = {}) {
  sequence += 1;
  const password = overrides.password || 'Passw0rd1';
  const passwordHash = await bcrypt.hash(password, 4);

  const user = await User.create({
    name: overrides.name || 'Test Resident',
    email: overrides.email || `user${sequence}@example.com`,
    passwordHash,
    role: overrides.role || 'resident',
  });

  return { user, password, token: signToken(user) };
}

export async function createTicket(user, overrides = {}) {
  return Ticket.create({
    title: 'Broken ceiling fan',
    description: 'The ceiling fan in the room makes a loud noise and stops spinning.',
    category: 'Electrical',
    priority: 'Medium',
    hostelBlock: 'A Block',
    roomNumber: '204',
    createdBy: user._id,
    ...overrides,
  });
}

export async function createComment(ticket, author, message = 'Any update on this?') {
  return Comment.create({ ticket: ticket._id, author: author._id, message });
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

export { app, request };
