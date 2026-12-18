import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import TicketStatusControls from '../TicketStatusControls.jsx';

const admin = { id: 'a1', role: 'admin' };
const owner = { id: 'r1', role: 'resident' };
const otherResident = { id: 'r2', role: 'resident' };

function ticketWithStatus(status) {
  return { status, createdBy: { id: owner.id, name: 'Rohan Mehta' } };
}

describe('TicketStatusControls', () => {
  it('shows only Start Progress for an admin on an Open ticket', () => {
    render(
      <TicketStatusControls ticket={ticketWithStatus('Open')} user={admin} onTransition={vi.fn()} />
    );

    expect(screen.getByRole('button', { name: 'Start Progress' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark Resolved' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('shows close and reopen options for an admin on a Resolved ticket', () => {
    render(
      <TicketStatusControls
        ticket={ticketWithStatus('Resolved')}
        user={admin}
        onTransition={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Confirm Fix & Close' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reopen Issue' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('shows only Reopen Ticket for an admin on a Closed ticket', () => {
    render(
      <TicketStatusControls
        ticket={ticketWithStatus('Closed')}
        user={admin}
        onTransition={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Reopen Ticket' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('lets the owner act on a Resolved ticket and calls onTransition', async () => {
    const user = userEvent.setup();
    const onTransition = vi.fn();
    render(
      <TicketStatusControls
        ticket={ticketWithStatus('Resolved')}
        user={owner}
        onTransition={onTransition}
      />
    );

    expect(screen.getByRole('button', { name: 'Confirm Fix & Close' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reopen Issue' }));

    expect(onTransition).toHaveBeenCalledWith('In Progress');
  });

  it('hides admin-only transitions from residents and hides everything from non-owners', () => {
    const { unmount } = render(
      <TicketStatusControls ticket={ticketWithStatus('Open')} user={owner} onTransition={vi.fn()} />
    );
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    unmount();

    render(
      <TicketStatusControls
        ticket={ticketWithStatus('Resolved')}
        user={otherResident}
        onTransition={vi.fn()}
      />
    );
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
