import Image from 'next/image';
import Link from 'next/link';

/** Home page picture of the tee in the works. The 3D model only loads on its own page. */
export function MoonTeePanel() {
  return (
    <section className="tee-panel" aria-labelledby="moon-tee">
      <div>
        <h2 id="moon-tee">Moon tee</h2>
        <p>The moon waits for its time to shine. We should do same as humans.</p>
        <Link className="button gold" href="/moon-tee">Turn it around in 3D</Link>
      </div>
      <div className="tee-panel-art">
        <div className="tee-moon" />
        <Image src="/moon-tee/still-2.webp" alt="Boxy black tee with a beige front panel that carries the MITE ORIGINALS badge and a quote about the moon" width={1400} height={1120} sizes="(min-width: 800px) 55vw, 115vw" />
      </div>
    </section>
  );
}
