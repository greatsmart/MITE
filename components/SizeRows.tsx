'use client';
import { useState } from 'react';

export function SizeRows({ initial }: { initial: Array<{ size: string; stock: number }> }) {
  const [rows, setRows] = useState(() => initial.map((r, key) => ({ ...r, key })));
  return (
    <fieldset className="form" style={{ gap: 12 }}>
      <legend><strong>Sizes and stock</strong></legend>
      {rows.map((r, i) => (
        <div className="stock-row" key={r.key}>
          <div className="field"><label htmlFor={`size-${r.key}`}>Size</label><input id={`size-${r.key}`} name="size" defaultValue={r.size} maxLength={20} /></div>
          <div className="field"><label htmlFor={`stock-${r.key}`}>In stock</label><input id={`stock-${r.key}`} name="stock" type="number" min={0} step={1} required defaultValue={r.stock} /></div>
          <button type="button" className="text-button" onClick={() => setRows(rows.filter((x) => x !== r))}>Remove<span className="vh"> size row {i + 1}</span></button>
        </div>
      ))}
      <div><button type="button" className="button plain small" onClick={() => setRows([...rows, { size: '', stock: 0, key: Math.max(-1, ...rows.map((r) => r.key)) + 1 }])}>Add a size</button></div>
    </fieldset>
  );
}
