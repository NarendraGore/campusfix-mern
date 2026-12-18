import api from './axios';

export async function fetchDashboardStats() {
  const { data } = await api.get('/dashboard/stats');
  return data.data;
}
