import { GLYPH } from '../data/glyphs';
import type { Note } from '../data/notes';

/** 높은음자리표 오선에 음을 하나(이어 연주에서는 둘이나 셋) 적는다. 오선 한 칸은 10 */
export function StaffNote({ notes, label, wide }: { readonly notes: readonly Note[]; readonly label: string; readonly wide?: boolean }) {
  const width = wide ? 115 : 44 + notes.length * 27;
  return (
    <svg className="staff" viewBox={`0 ${wide && notes[0]!.step < 9 ? -17 : -27} ${width} 86`} role="img" aria-label={label}>
      {[0, 10, 20, 30, 40].map((y) => <line key={y} x1="0" x2={width} y1={y} y2={y} stroke="currentColor" strokeWidth={wide ? "1" : "1.3"} />)}
      <path d={GLYPH.clef} transform={wide ? "translate(10 30)" : "translate(3 30)"} fill="currentColor" />
      {notes.map(({ step, accidental, id }, i) => {
        const x = wide ? 68 : 50 + i * 27;
        const y = 40 - step * 5;
        const down = step >= 4;
        const ledgers = [50, -10, -20].filter((line) => (line > 40 ? y >= line : y <= line));
        return (
          <g className="tone-mark" key={`${id}-${i}`}>
            {ledgers.map((line) => <line key={line} x1={x - 4.5} x2={x + 16.3} y1={line} y2={line} stroke="currentColor" strokeWidth="1.6" />)}
            <path d={GLYPH.head} transform={`translate(${x} ${y})`} fill="currentColor" />
            <line x1={down ? x + 0.7 : x + 11.1} x2={down ? x + 0.7 : x + 11.1} y1={y + (down ? 1.6 : -1.6)} y2={y + (down ? 33 : -33)} stroke="currentColor" strokeWidth="1.4" />
            {accidental ? <path d={accidental === '♯' ? GLYPH.sharp : GLYPH.flat} transform={`translate(${x - 13} ${y})`} fill="currentColor" /> : null}
          </g>
        );
      })}
    </svg>
  );
}
