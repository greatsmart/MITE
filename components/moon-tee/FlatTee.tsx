import { Mark } from '@/components/Mark';

// The sewing pattern in centimetres, the same numbers the 3D tee is cut from (garments/moon-tee).
const half = 'L27 5.4Q30.6 6.6 33.6 8.65L50.2 17.6L40.6 36.4L34.6 33.05Q31.2 31.2 31 35.4L31 72';
const other = 'L-31 35.4Q-31.2 31.2 -34.6 33.05L-40.6 36.4L-50.2 17.6L-33.6 8.65Q-30.6 6.6 -27 5.4L-10 0';
const body = (neck: number) => `M-10 0C-10 ${neck * 1.33} 10 ${neck * 1.33} 10 0${half}L-31 72${other}Z`;
const collar = (neck: number) => `M-10 0C-10 ${neck * 1.33} 10 ${neck * 1.33} 10 0L7.4 -1.6C7.4 ${neck * 1.33 - 4.4} -7.4 ${neck * 1.33 - 4.4} -7.4 -1.6Z`;

function Side({ back }: { back?: boolean }) {
  const neck = back ? 2.6 : 9;
  return (
    <g>
      <path className="flat-black" d={body(neck)} />
      {!back && <path className="flat-beige" d="M-17 12.5H17V72H-17Z" />}
      <path className="flat-black" d={collar(neck)} />
      <g className="flat-seam">
        <path d={collar(neck)} />
        <path d="M29.7 6.45Q27.4 20 31.7 31.65M-29.7 6.45Q-27.4 20 -31.7 31.65" />
        {!back && <path d="M-28.8 12.5H28.8M-17 12.5V72M17 12.5V72" />}
      </g>
      <g className="flat-stitch">
        <path d="M-31 70H31M-48.4 18.6L-39.6 35.8M48.4 18.6L39.6 35.8" />
      </g>
    </g>
  );
}

export function FlatTee() {
  return (
    <figure className="flat">
      <div>
        <svg viewBox="-59 -5 111 92" role="img" aria-label="Front pattern: 62 cm wide and 72 cm long, with a 34 cm wide panel.">
          <Side />
          <g className="flat-size">
            <path d="M-31 77H31M-31 75.5V78.5M31 75.5V78.5M-55 0V72M-56.5 0H-53.5M-56.5 72H-53.5" />
            <text x="0" y="84" textAnchor="middle">62 cm</text>
            <text x="-52" y="60">72 cm</text>
            <text className="flat-on" x="0" y="66" textAnchor="middle">34 cm panel</text>
          </g>
        </svg>
        <svg viewBox="-55.5 -5 111 92" role="img" aria-label="Back pattern: all black, with the monogram low on the right.">
          <Side back />
          <svg x="17.5" y="56.5" width="6" height="9" className="flat-mark"><Mark /></svg>
        </svg>
      </div>
      <figcaption>Front and back of our first pattern. Sizes may change after the first sample is sewn.</figcaption>
    </figure>
  );
}
