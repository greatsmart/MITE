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
        <a className="button" href="/moon-tee/the-moon-tee-tech-pack.pdf" download>Download the PDF</a>
      </div>
      <ul className="pack">
        {PAGES.map(([name, text], i) => (
          <li key={name}>
            <a href={`/moon-tee/tech-pack-${i + 1}.webp`} aria-label={`Open the ${name.toLowerCase()} page`}>
              <Image src={`/moon-tee/tech-pack-${i + 1}.webp`} alt="" width={2381} height={1683} sizes="(min-width: 800px) 47vw, 100vw" />
            </a>
            <h3>{name}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
