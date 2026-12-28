'use client';
import { startTransition, useActionState } from 'react';
import type { Result } from '@/app/actions';

interface Props {
  action: (state: Result, form: FormData) => Promise<Result>;
  children?: React.ReactNode;
  label: string;
  className?: string;
  button?: string;
}

/** A form that stays put and says what happened. */
export function ActionForm({ action, children, label, className = 'form', button = 'button' }: Props) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form className={className} onSubmit={(e) => {
      // Submitting this way keeps what was typed if something needs fixing.
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      startTransition(() => run(form));
    }}>
      {children}
      <div aria-live="polite">{state && !pending && <p className={state.ok ? 'message' : 'message error'}>{state.text}</p>}</div>
      <div><button className={button} disabled={pending}>{pending ? 'Saving…' : label}</button></div>
    </form>
  );
}
