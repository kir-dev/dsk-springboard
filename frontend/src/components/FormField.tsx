import { cn } from 'cn';
import { CircleAlert } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { ApiError, errorMessage } from '@/api/client';
import { Label } from '@/components/ui/label';

interface ControlProps {
  id: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

interface Props {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  /** Has to pass these on to the input, that is how the label and the error belong to it. */
  children: (control: ControlProps) => ReactNode;
}

export function FormField({ label, error, hint, className, children }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={cn('flex gap-1 text-xs', error ? 'font-medium' : 'text-muted-foreground')}>
          {error && <CircleAlert className="text-destructive size-4 shrink-0" aria-hidden />}
          {note}
        </p>
      )}
    </div>
  );
}

/** The messages of the server by field name. */
export const fieldErrorsOf = (error: unknown): Record<string, string> =>
  error instanceof ApiError ? error.fieldErrors : {};

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="error-note">
      {errorMessage(error)}
    </p>
  );
}
