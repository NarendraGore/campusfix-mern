import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TicketsPage from '../TicketsPage.jsx';
import { fetchTickets } from '../../api/tickets.api.js';
import { makeAdmin, makeResident, renderWithProviders } from '../../test/testUtils.jsx';

vi.mock('../../api/tickets.api.js', () => ({
  fetchTickets: vi.fn(),
}));

const ticket = {
  id: 't1',
  title: 'Broken fan in room 204',
  description: 'The fan does not rotate at all.',
  category: 'Electrical',
  priority: 'High',
  hostelBlock: 'A Block',
  roomNumber: '204',
  status: 'Open',
  assignedTo: null,
  createdAt: '2026-01-12T10:00:00.000Z',
  createdBy: { id: 'r1', name: 'Rohan Mehta' },
};

function renderTickets(auth = makeResident()) {
  return renderWithProviders(<TicketsPage />, { route: '/tickets', auth });
}

describe('TicketsPage', () => {
  beforeEach(() => {
    fetchTickets.mockReset();
  });

  it('shows the tickets returned by the API and the result count', async () => {
    fetchTickets.mockResolvedValue({
      tickets: [ticket],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderTickets();

    expect(await screen.findByText('Broken fan in room 204')).toBeInTheDocument();
    expect(screen.getByText('My Tickets')).toBeInTheDocument();
    expect(screen.getByText(/Showing/)).toHaveTextContent('Showing 1–1 of 1 ticket');
    expect(fetchTickets).toHaveBeenCalledWith({
      q: '',
      status: '',
      category: '',
      priority: '',
      page: 1,
      limit: 10,
    });
  });

  it('shows the empty state and uses role-aware headings', async () => {
    fetchTickets.mockResolvedValue({
      tickets: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    renderTickets(makeAdmin());

    expect(await screen.findByText('No tickets yet')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'All Tickets' })).toBeInTheDocument();
  });

  it('shows an error state and retries the request when Try again is clicked', async () => {
    const user = userEvent.setup();
    fetchTickets
      .mockRejectedValueOnce({
        response: { status: 500, data: { message: 'Server exploded' } },
      })
      .mockResolvedValueOnce({
        tickets: [ticket],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

    renderTickets();

    expect(await screen.findByText('Server exploded')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText('Broken fan in room 204')).toBeInTheDocument();
    expect(fetchTickets).toHaveBeenCalledTimes(2);
  });
});
