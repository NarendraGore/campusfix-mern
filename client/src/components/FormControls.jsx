import { useId } from 'react';
import { cx } from '../utils/cx.js';

const baseControl =
  'w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-500';

function controlClass(error) {
  return cx(
    baseControl,
    error
      ? 'border-red-400 focus:border-red-500'
      : 'border-slate-300 focus:border-indigo-500'
  );
}

function FieldWrapper({ label, htmlFor, error, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ label, id, error, hint, className = '', ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <FieldWrapper label={label} htmlFor={inputId} error={error} hint={hint}>
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        className={cx(controlClass(error), className)}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Select({ label, id, error, hint, children, className = '', ...props }) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <FieldWrapper label={label} htmlFor={selectId} error={error} hint={hint}>
      <select
        id={selectId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
        className={cx(controlClass(error), className)}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

export function Textarea({ label, id, error, hint, className = '', ...props }) {
  const generatedId = useId();
  const textareaId = id || generatedId;

  return (
    <FieldWrapper label={label} htmlFor={textareaId} error={error} hint={hint}>
      <textarea
        id={textareaId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined}
        className={cx(controlClass(error), 'min-h-28 resize-y', className)}
        {...props}
      />
    </FieldWrapper>
  );
}
