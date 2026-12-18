import * as authService from '../services/auth.service.js';

export async function register(req, res) {
  const result = await authService.register(req.validated.body);
  res.status(201).json({ success: true, data: result });
}

export async function login(req, res) {
  const result = await authService.login(req.validated.body);
  res.status(200).json({ success: true, data: result });
}

export async function me(req, res) {
  const user = await authService.getMe(req.user._id);
  res.status(200).json({ success: true, data: { user } });
}
