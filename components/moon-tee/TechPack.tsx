import Image from 'next/image';

const PAGES = [
  ['The design', 'Front, back, fabric, colours, close-ups and wash care.'],
  ['Measurements', 'Every point to measure on sizes M, L and XL.'],
  ['Artwork', 'The size and place of the badge, words and monogram.'],
  ['Construction', 'Materials, pieces to cut and the sewing order.'],
];

export function TechPack() {
  return (
    <section className="section" aria-labelledby="tech-pack">
      <div className="section-head">
        <h2 id="tech-pack">Tech pack</h2>
      </div>
      <ul className="pack">
        {PAGES.map(([name, text], i) => (
          <li key={name}>
            <Image src={`/moon-tee/tech-pack-${i + 1}.webp`} alt={`Tech pack page: ${name.toLowerCase()}`} width={2381} height={1683} sizes="(min-width: 1300px) 1200px, 100vw" />
            <h3>{name}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
