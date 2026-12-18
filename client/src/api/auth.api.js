import api from './axios';

export async function registerRequest(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
}

export async function loginRequest(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data.data;
}

export async function getMeRequest() {
  const { data } = await api.get('/auth/me');
  return data.data.user;
}
