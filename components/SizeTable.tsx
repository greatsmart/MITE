const TOPS = [['S', '54', '70'], ['M', '57', '72'], ['L', '60', '74'], ['XL', '63', '76'], ['XXL', '66', '78']];
const BOTTOMS = [['S', '71–76', '102'], ['M', '77–82', '104'], ['L', '83–88', '106'], ['XL', '89–95', '108'], ['XXL', '96–102', '110']];

function Table({ caption, heads, rows }: { caption: string; heads: string[]; rows: string[][] }) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="vh">{caption}</caption>
        <thead><tr>{heads.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map(([s, ...r]) => <tr key={s}><th scope="row">{s}</th>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function SizeTable({ kind }: { kind: 'tops' | 'bottoms' }) {
  return kind === 'tops'
    ? <Table caption="Tops, measured flat" heads={['Size', 'Chest, cm', 'Length, cm']} rows={TOPS} />
    : <Table caption="Trousers and shorts" heads={['Size', 'Waist, cm', 'Trouser length, cm']} rows={BOTTOMS} />;
}
