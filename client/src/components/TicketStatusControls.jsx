import Button from './Button.jsx';
import { TRANSITION_LABELS } from '../utils/constants.js';
import { getAvailableTransitions } from '../utils/ticketPermissions.js';

export default function TicketStatusControls({ ticket, user, onTransition, loadingStatus }) {
  const transitions = getAvailableTransitions(ticket, user);
  if (transitions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {transitions.map((nextStatus) => {
        const key = `${ticket.status}->${nextStatus}`;
        const variant =
          nextStatus === 'Closed' || nextStatus === 'Resolved' ? 'primary' : 'secondary';

        return (
          <Button
            key={nextStatus}
            variant={variant}
            size="sm"
            loading={loadingStatus === nextStatus}
            disabled={Boolean(loadingStatus) && loadingStatus !== nextStatus}
            onClick={() => onTransition(nextStatus)}
          >
            {TRANSITION_LABELS[key] || `Move to ${nextStatus}`}
          </Button>
        );
      })}
    </div>
  );
}
