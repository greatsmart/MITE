'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page stack">
      <h1>This page didn’t load</h1>
      <p>Your bag and orders are safe. Try again, and if it keeps happening wait a minute first.</p>
      <button className="button" onClick={reset}>Try again</button>
    </div>
  );
}
