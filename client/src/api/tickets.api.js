import api from './axios';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== undefined && value !== null
    )
  );
}

export async function fetchTickets(params) {
  const { data } = await api.get('/tickets', { params: cleanParams(params) });
  return { tickets: data.data, meta: data.meta };
}

export async function fetchTicket(id) {
  const { data } = await api.get(`/tickets/${id}`);
  return data.data;
}

export async function createTicket(payload) {
  const { data } = await api.post('/tickets', payload);
  return data.data;
}

export async function updateTicketStatus(id, status) {
  const { data } = await api.patch(`/tickets/${id}/status`, { status });
  return data.data;
}

export async function assignTicket(id, assignedTo) {
  const { data } = await api.patch(`/tickets/${id}/assign`, { assignedTo });
  return data.data;
}

export async function addComment(id, message) {
  const { data } = await api.post(`/tickets/${id}/comments`, { message });
  return data.data;
}
