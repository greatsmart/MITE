export const MARK = 'M480 296H776V332H480ZM628.5 342L653 411V544L765 426L775 918L727 926L717 528L654.5 603V840L631 925L607 840V603L543 528V640C543 735 452 806 350 821C440 779 493 725 493 640L492 427L606 543V411Z';

/** The monogram from the MITE ORIGINALS badge, redrawn as a vector. It takes the text colour around it. */
export function Mark() {
  return (
    <svg className="mark" viewBox="350 296 426 630" aria-hidden="true" focusable="false">
      <path fill="currentColor" d={MARK} />
    </svg>
  );
}
