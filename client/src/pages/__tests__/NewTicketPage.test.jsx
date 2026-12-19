import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NewTicketPage from '../NewTicketPage.jsx';
import { createTicket } from '../../api/tickets.api.js';
import { renderWithProviders } from '../../test/testUtils.jsx';

vi.mock('../../api/tickets.api.js', () => ({
  createTicket: vi.fn(),
  fetchTicket: vi.fn(),
  updateTicketStatus: vi.fn(),
  assignTicket: vi.fn(),
  addComment: vi.fn(),
}));

function renderNewTicket() {
  return renderWithProviders(
    <Routes>
      <Route path="/tickets/new" element={<NewTicketPage />} />
      <Route path="/tickets/:id" element={<div>Ticket Detail Page</div>} />
    </Routes>,
    { route: '/tickets/new' }
  );
}

async function fillValidForm(user) {
  await user.type(screen.getByLabelText('Title'), 'Fix ceiling fan in room 204');
  await user.type(
    screen.getByLabelText('Description'),
    'The fan makes a loud noise and does not rotate properly.'
  );
  await user.selectOptions(screen.getByLabelText('Category'), 'Electrical');
  await user.type(screen.getByLabelText('Hostel block'), 'A Block');
  await user.type(screen.getByLabelText('Room number'), '204');
}

describe('NewTicketPage', () => {
  beforeEach(() => {
    createTicket.mockReset();
  });

  it('shows an inline error for a short title without calling the API', async () => {
    const user = userEvent.setup();
    renderNewTicket();

    await user.type(screen.getByLabelText('Title'), 'Fan');
    await user.type(
      screen.getByLabelText('Description'),
      'The fan makes a loud noise and does not rotate properly.'
    );
    await user.selectOptions(screen.getByLabelText('Category'), 'Electrical');
    await user.type(screen.getByLabelText('Hostel block'), 'A Block');
    await user.type(screen.getByLabelText('Room number'), '204');
    await user.click(screen.getByRole('button', { name: 'Create Ticket' }));

    expect(screen.getByText('Title must be at least 5 characters')).toBeInTheDocument();
    expect(createTicket).not.toHaveBeenCalled();
  });

  it('displays API field errors returned by the server', async () => {
    const user = userEvent.setup();
    createTicket.mockRejectedValue({
      response: {
        status: 400,
        data: {
          success: false,
          message: 'Validation failed',
          errors: { title: 'Title is already in use' },
        },
      },
    });
    renderNewTicket();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create Ticket' }));

    expect(await screen.findByText('Title is already in use')).toBeInTheDocument();
    expect(screen.getByText('Validation failed')).toBeInTheDocument();
    expect(createTicket).toHaveBeenCalledWith({
      title: 'Fix ceiling fan in room 204',
      description: 'The fan makes a loud noise and does not rotate properly.',
      category: 'Electrical',
      priority: 'Medium',
      hostelBlock: 'A Block',
      roomNumber: '204',
    });
  });

  it('creates the ticket and navigates to its detail page', async () => {
    const user = userEvent.setup();
    createTicket.mockResolvedValue({ id: 'new-ticket-id' });
    renderNewTicket();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create Ticket' }));

    expect(await screen.findByText('Ticket Detail Page')).toBeInTheDocument();
    expect(createTicket).toHaveBeenCalledTimes(1);
  });

  it('shows required errors for empty fields without calling the API', async () => {
    const user = userEvent.setup();
    renderNewTicket();

    await user.click(screen.getByRole('button', { name: 'Create Ticket' }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(screen.getByText('Category is required')).toBeInTheDocument();
    expect(screen.getByText('Hostel block is required')).toBeInTheDocument();
    expect(screen.getByText('Room number is required')).toBeInTheDocument();
    expect(createTicket).not.toHaveBeenCalled();
  });

  it('disables the submit button while the create request is in flight', async () => {
    const user = userEvent.setup();
    let resolveCreate;
    createTicket.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve;
      })
    );
    renderNewTicket();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create Ticket' }));

    expect(screen.getByRole('button', { name: /creating ticket/i })).toBeDisabled();

    resolveCreate({ id: 'new-ticket-id' });
    expect(await screen.findByText('Ticket Detail Page')).toBeInTheDocument();
  });

  it('shows a server error inline without navigating on conflict', async () => {
    const user = userEvent.setup();
    createTicket.mockRejectedValue({
      response: { status: 409, data: { success: false, message: 'Title already exists' } },
    });
    renderNewTicket();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create Ticket' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title already exists');
    expect(screen.queryByText('Ticket Detail Page')).not.toBeInTheDocument();
  });
});
