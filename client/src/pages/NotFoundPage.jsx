import { FileQuestion } from 'lucide-react';
import LinkButton from '../components/LinkButton.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="rounded-full bg-indigo-50 p-4">
        <FileQuestion className="h-10 w-10 text-indigo-600" aria-hidden="true" />
      </div>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-indigo-600">404</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The page you are looking for does not exist or may have been moved.
      </p>
      <LinkButton to="/" className="mt-6">
        Go to Dashboard
      </LinkButton>
    </div>
  );
}
