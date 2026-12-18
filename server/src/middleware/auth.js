import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new ApiError(401, 'Authentication required');
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    if (!payload.sub) {
      throw new ApiError(401, 'Invalid token');
    }

    let user = null;
    try {
      user = await User.findById(payload.sub);
    } catch {
      user = null;
    }

    if (!user) {
      throw new ApiError(401, 'Invalid token');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
