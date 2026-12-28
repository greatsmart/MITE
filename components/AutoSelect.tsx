'use client';

/** A quantity menu that saves as soon as it changes, with a button when scripts are off. */
export function QuantitySelect({ action, variant, name, value, max }: { action: (form: FormData) => Promise<void>; variant: string; name: string; value: number; max: number }) {
  return (
    <form action={action}>
      <input type="hidden" name="variant" value={variant} />
      <label className="vh" htmlFor={`q-${variant}`}>Quantity of {name}</label>
      <select id={`q-${variant}`} name="quantity" key={value} defaultValue={value} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {Array.from({ length: Math.max(max, value) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
      <noscript><button className="text-button">Update</button></noscript>
    </form>
  );
}
