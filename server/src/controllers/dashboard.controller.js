import * as dashboardService from '../services/dashboard.service.js';

export async function getStats(req, res) {
  const stats = await dashboardService.getStats(req.user);
  res.status(200).json({ success: true, data: stats });
}
