import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TicketCard from '../TicketCard.jsx';
import { renderWithProviders } from '../../test/testUtils.jsx';

const ticket = {
  id: 'ticket-123',
  title: 'Ceiling fan sparks in room 204',
  description: 'The fan sparks when turned above speed 2.',
  category: 'Electrical',
  priority: 'High',
  hostelBlock: 'A Block',
  roomNumber: '204',
  status: 'In Progress',
  assignedTo: 'Ramesh - Electrician',
  createdAt: '2026-01-12T10:00:00.000Z',
  createdBy: { id: 'r1', name: 'Rohan Mehta' },
};

describe('TicketCard', () => {
  it('renders title, badges, location, assignee, and formatted date with a detail link', () => {
    renderWithProviders(<TicketCard ticket={ticket} />);

    const link = screen.getByRole('link', { name: ticket.title });
    expect(link).toHaveAttribute('href', '/tickets/ticket-123');
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('A Block · Room 204')).toBeInTheDocument();
    expect(screen.getByText('Electrical')).toBeInTheDocument();
    expect(screen.getByText('Ramesh - Electrician')).toBeInTheDocument();
    expect(screen.getByText('12 Jan 2026')).toBeInTheDocument();
    expect(screen.getByText('Reported by Rohan Mehta')).toBeInTheDocument();
  });
});
