import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import Button from '../components/Button.jsx';
import { Input, Select, Textarea } from '../components/FormControls.jsx';
import LinkButton from '../components/LinkButton.jsx';
import { createTicket } from '../api/tickets.api.js';
import { getApiError } from '../utils/apiError.js';
import { TICKET_CATEGORIES, TICKET_PRIORITIES } from '../utils/constants.js';
import { validateTicket } from '../utils/validators.js';

const initialValues = {
  title: '',
  description: '',
  category: '',
  priority: 'Medium',
  hostelBlock: '',
  roomNumber: '',
};

export default function NewTicketPage() {
  const navigate = useNavigate();

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const nextErrors = validateTicket(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const ticket = await createTicket({
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        priority: values.priority,
        hostelBlock: values.hostelBlock.trim(),
        roomNumber: values.roomNumber.trim(),
      });
      toast.success('Ticket created successfully');
      navigate(`/tickets/${ticket.id}`);
    } catch (error) {
      const apiError = getApiError(error);
      setFormError(apiError.message);
      if (Object.keys(apiError.fieldErrors).length > 0) setErrors(apiError.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/tickets"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to tickets
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Report a maintenance issue</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Give the maintenance team enough detail to find and fix the problem quickly.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {formError ? (
            <div
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <Input
            label="Title"
            id="ticket-title"
            name="title"
            placeholder="e.g. Ceiling fan sparks in room 204"
            value={values.title}
            error={errors.title}
            hint="Short summary, 5–100 characters."
            onChange={(event) => updateField('title', event.target.value)}
          />

          <Textarea
            label="Description"
            id="ticket-description"
            name="description"
            rows={5}
            placeholder="Describe what is wrong, when it started, and anything the staff should know before visiting."
            value={values.description}
            error={errors.description}
            hint={`${values.description.trim().length}/1000 characters (minimum 10).`}
            onChange={(event) => updateField('description', event.target.value)}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="Category"
              id="ticket-category"
              name="category"
              value={values.category}
              error={errors.category}
              onChange={(event) => updateField('category', event.target.value)}
            >
              <option value="">Select a category</option>
              {TICKET_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>

            <Select
              label="Priority"
              id="ticket-priority"
              name="priority"
              value={values.priority}
              error={errors.priority}
              onChange={(event) => updateField('priority', event.target.value)}
            >
              {TICKET_PRIORITIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>

            <Input
              label="Hostel block"
              id="ticket-hostel-block"
              name="hostelBlock"
              placeholder="e.g. A Block"
              value={values.hostelBlock}
              error={errors.hostelBlock}
              onChange={(event) => updateField('hostelBlock', event.target.value)}
            />

            <Input
              label="Room number"
              id="ticket-room-number"
              name="roomNumber"
              placeholder="e.g. 204"
              value={values.roomNumber}
              error={errors.roomNumber}
              onChange={(event) => updateField('roomNumber', event.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <LinkButton to="/tickets" variant="secondary" className="w-full sm:w-auto">
              Cancel
            </LinkButton>
            <Button type="submit" loading={submitting} className="w-full sm:w-auto">
              {submitting ? 'Creating ticket...' : 'Create Ticket'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
