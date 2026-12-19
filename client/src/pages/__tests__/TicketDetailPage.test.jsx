import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TicketDetailPage from '../TicketDetailPage.jsx';
import {
  addComment,
  assignTicket,
  fetchTicket,
  updateTicketStatus,
} from '../../api/tickets.api.js';
import { makeAdmin, makeResident, renderWithProviders } from '../../test/testUtils.jsx';

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));
vi.mock('../../api/tickets.api.js', () => ({
  fetchTicket: vi.fn(),
  createTicket: vi.fn(),
  updateTicketStatus: vi.fn(),
  assignTicket: vi.fn(),
  addComment: vi.fn(),
}));

function makeTicket(overrides = {}) {
  return {
    id: 't1',
    title: 'Ceiling fan sparks in room 204',
    description: 'The fan sparks when turned above speed 2.',
    category: 'Electrical',
    priority: 'High',
    hostelBlock: 'A Block',
    roomNumber: '204',
    status: 'Resolved',
    assignedTo: 'Ramesh - Electrician',
    resolvedAt: '2026-01-12T10:00:00.000Z',
    createdAt: '2026-01-10T10:00:00.000Z',
    createdBy: { id: 'r1', name: 'Rohan Mehta', email: 'rohan@example.com' },
    ...overrides,
  };
}

function renderDetail(auth = makeResident()) {
  return renderWithProviders(
    <Routes>
      <Route path="/tickets/:id" element={<TicketDetailPage />} />
    </Routes>,
    { route: '/tickets/t1', auth }
  );
}

describe('TicketDetailPage', () => {
  beforeEach(() => {
    fetchTicket.mockReset();
    updateTicketStatus.mockReset();
    assignTicket.mockReset();
    addComment.mockReset();
    toast.success.mockReset();
    toast.error.mockReset();
  });

  it('shows Confirm Fix and Reopen for a resident on a Resolved ticket and hides admin controls', async () => {
    const user = userEvent.setup();
    const ticket = makeTicket();
    fetchTicket.mockResolvedValue({ ticket, comments: [] });

    renderDetail();

    expect(await screen.findByText('Ceiling fan sparks in room 204')).toBeInTheDocument();
    expect(screen.getByText('Was your issue resolved?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm Fix & Close' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reopen Issue/i })).toBeInTheDocument();
    expect(screen.queryByText('Admin Controls')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Assigned staff')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reopen Issue/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Reopen this issue?')).toBeInTheDocument();
  });

  it('reopens a Resolved ticket after confirmation and refreshes the ticket', async () => {
    const user = userEvent.setup();
    const resolvedTicket = makeTicket();
    const reopenedTicket = makeTicket({ status: 'In Progress', resolvedAt: null });

    fetchTicket
      .mockResolvedValueOnce({ ticket: resolvedTicket, comments: [] })
      .mockResolvedValueOnce({ ticket: reopenedTicket, comments: [] });
    updateTicketStatus.mockResolvedValue(reopenedTicket);

    renderDetail();

    await screen.findByText('Ceiling fan sparks in room 204');
    await user.click(screen.getByRole('button', { name: /Reopen Issue/i }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Reopen Issue/i }));

    expect(updateTicketStatus).toHaveBeenCalledWith('t1', 'In Progress');
    expect(
      await screen.findByText(
        'The maintenance team is working on this issue. Add a comment if you have more details.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows admin controls and assigns staff for an admin', async () => {
    const user = userEvent.setup();
    const ticket = makeTicket({ status: 'Open', assignedTo: null });
    fetchTicket.mockResolvedValue({ ticket, comments: [] });
    assignTicket.mockResolvedValue({ ...ticket, assignedTo: 'Suresh - Carpenter' });

    renderDetail(makeAdmin());

    expect(await screen.findByText('Admin Controls')).toBeInTheDocument();
    expect(screen.queryByText('Was your issue resolved?')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Assigned staff'), 'Suresh - Carpenter');
    await user.click(screen.getByRole('button', { name: /save assignment/i }));

    expect(assignTicket).toHaveBeenCalledWith('t1', 'Suresh - Carpenter');
  });

  it('renders existing comments with author, admin badge, and timestamp', async () => {
    const ticket = makeTicket();
    fetchTicket.mockResolvedValue({
      ticket,
      comments: [
        {
          id: 'c1',
          message: 'Electrician will visit at 4 PM.',
          author: { id: 'a1', name: 'Campus Admin', role: 'admin' },
          createdAt: '2026-01-12T11:00:00.000Z',
        },
        {
          id: 'c2',
          message: 'Thanks, I will be in the room.',
          author: { id: 's1', name: 'Sneha Rao', role: 'resident' },
          createdAt: '2026-01-12T11:05:00.000Z',
        },
      ],
    });

    renderDetail();

    const firstMessage = await screen.findByText('Electrician will visit at 4 PM.');
    expect(screen.getByText('Campus Admin')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('Sneha Rao')).toBeInTheDocument();
    expect(screen.getByText(/Comments/)).toHaveTextContent('Comments (2)');
    expect(within(firstMessage.closest('li')).getByText(/2026/)).toBeInTheDocument();
  });

  it('lets the resident owner post a comment on a Resolved ticket', async () => {
    const user = userEvent.setup();
    const ticket = makeTicket();
    fetchTicket.mockResolvedValue({ ticket, comments: [] });
    addComment.mockResolvedValue({
      id: 'c1',
      message: 'The fan is still noisy.',
      author: { id: 'r1', name: 'Rohan Mehta', role: 'resident' },
      createdAt: '2026-01-12T11:00:00.000Z',
    });

    renderDetail();
    await screen.findByText('Ceiling fan sparks in room 204');

    await user.type(screen.getByLabelText('Add a comment'), '  The fan is still noisy.  ');
    await user.click(screen.getByRole('button', { name: /post comment/i }));

    expect(addComment).toHaveBeenCalledWith('t1', 'The fan is still noisy.');
    expect(await screen.findByText('The fan is still noisy.')).toBeInTheDocument();
    expect(screen.getByText(/Comments/)).toHaveTextContent('Comments (1)');
  });

  it('asks for confirmation, closes a Resolved ticket, and refreshes the ticket', async () => {
    const user = userEvent.setup();
    const resolvedTicket = makeTicket();
    const closedTicket = makeTicket({ status: 'Closed' });

    fetchTicket
      .mockResolvedValueOnce({ ticket: resolvedTicket, comments: [] })
      .mockResolvedValueOnce({ ticket: closedTicket, comments: [] });
    updateTicketStatus.mockResolvedValue(closedTicket);

    renderDetail();
    await screen.findByText('Ceiling fan sparks in room 204');
    await user.click(screen.getByRole('button', { name: 'Confirm Fix & Close' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Close this ticket?')).toBeInTheDocument();
    expect(updateTicketStatus).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Confirm Fix & Close' }));

    expect(updateTicketStatus).toHaveBeenCalledWith('t1', 'Closed');
    expect(
      await screen.findByText(
        'This ticket is closed. If the problem returns, ask an admin to reopen it.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText('Was your issue resolved?')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fetchTicket).toHaveBeenCalledTimes(2);
  });

  it('shows an error toast and keeps the ticket unchanged when a transition fails', async () => {
    const user = userEvent.setup();
    const ticket = makeTicket();
    fetchTicket.mockResolvedValue({ ticket, comments: [] });
    updateTicketStatus.mockRejectedValue({
      response: {
        status: 403,
        data: { message: 'Only an admin can perform this status change' },
      },
    });

    renderDetail();
    await screen.findByText('Ceiling fan sparks in room 204');
    await user.click(screen.getByRole('button', { name: /Reopen Issue/i }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: /Reopen Issue/i })
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Only an admin can perform this status change')
    );
    expect(updateTicketStatus).toHaveBeenCalledWith('t1', 'In Progress');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        'The maintenance team is working on this issue. Add a comment if you have more details.'
      )
    ).not.toBeInTheDocument();
    expect(fetchTicket).toHaveBeenCalledTimes(1);
  });
});
