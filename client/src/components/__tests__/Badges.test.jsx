import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PriorityBadge from '../PriorityBadge.jsx';
import StatusBadge from '../StatusBadge.jsx';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../../utils/constants.js';

describe('Badges', () => {
  it('renders a label for every ticket status', () => {
    TICKET_STATUSES.forEach((status) => {
      const { unmount } = render(<StatusBadge status={status} />);
      expect(screen.getByText(status)).toBeInTheDocument();
      unmount();
    });
  });

  it('renders a label for every ticket priority', () => {
    TICKET_PRIORITIES.forEach((priority) => {
      const { unmount } = render(<PriorityBadge priority={priority} />);
      expect(screen.getByText(priority)).toBeInTheDocument();
      unmount();
    });
  });
});
