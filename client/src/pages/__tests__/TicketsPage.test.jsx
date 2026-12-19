import { screen, waitFor } from '@testing-library/react';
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

function renderTickets(auth = makeResident(), route = '/tickets') {
  return renderWithProviders(<TicketsPage />, { route, auth });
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

  it('applies a status filter to the API request', async () => {
    const user = userEvent.setup();
    fetchTickets.mockResolvedValue({
      tickets: [ticket],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderTickets();
    await screen.findByText('Broken fan in room 204');

    await user.selectOptions(screen.getByLabelText('Status'), 'Open');

    await waitFor(() =>
      expect(fetchTickets).toHaveBeenLastCalledWith({
        q: '',
        status: 'Open',
        category: '',
        priority: '',
        page: 1,
        limit: 10,
      })
    );
  });

  it('debounces the search input and sends the trimmed query', async () => {
    const user = userEvent.setup();
    fetchTickets.mockResolvedValue({
      tickets: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    renderTickets();
    await screen.findByText('No tickets yet');

    await user.type(screen.getByLabelText('Search'), '  fan  ');

    await waitFor(
      () =>
        expect(fetchTickets).toHaveBeenLastCalledWith({
          q: 'fan',
          status: '',
          category: '',
          priority: '',
          page: 1,
          limit: 10,
        }),
      { timeout: 2000 }
    );
  });

  it('requests the next page when Next is clicked', async () => {
    const user = userEvent.setup();
    const pageOneTickets = Array.from({ length: 10 }, (_, index) => ({
      ...ticket,
      id: `t${index + 1}`,
      title: `Ticket number ${index + 1}`,
    }));
    fetchTickets.mockResolvedValue({
      tickets: pageOneTickets,
      meta: { page: 1, limit: 10, total: 12, totalPages: 2 },
    });

    renderTickets();
    await screen.findByText('Ticket number 1');

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() =>
      expect(fetchTickets).toHaveBeenLastCalledWith({
        q: '',
        status: '',
        category: '',
        priority: '',
        page: 2,
        limit: 10,
      })
    );
  });

  it('clears active filters and search back to the default query', async () => {
    const user = userEvent.setup();
    fetchTickets.mockResolvedValue({
      tickets: [ticket],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderTickets(makeResident(), '/tickets?q=fan&status=Open&category=Electrical');

    await screen.findByText('Broken fan in room 204');
    expect(fetchTickets).toHaveBeenLastCalledWith({
      q: 'fan',
      status: 'Open',
      category: 'Electrical',
      priority: '',
      page: 1,
      limit: 10,
    });

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    await waitFor(() =>
      expect(fetchTickets).toHaveBeenLastCalledWith({
        q: '',
        status: '',
        category: '',
        priority: '',
        page: 1,
        limit: 10,
      })
    );
    expect(screen.getByLabelText('Search')).toHaveValue('');
  });
});
