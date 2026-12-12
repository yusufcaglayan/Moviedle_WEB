import type { Player } from '../domain/match';

const HOLES = [9, 23, 71, 85];

/** X: two crossed strips of film. */
function FilmStripX() {
  const strip = (angle: number) => (
    <g transform={`rotate(${angle} 50 50)`}>
      <rect x="39" y="2" width="22" height="96" rx="6" fill="currentColor" />
      {HOLES.flatMap((y) => [42.5, 53.5].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="6" rx="1" fill="#000" fillOpacity={0.45} />))}
    </g>
  );
  return <svg viewBox="0 0 100 100" className="cg-mark cg-mark-x" focusable="false">{strip(45)}{strip(-45)}</svg>;
}

/** O: a film reel. */
function FilmReelO() {
  const holes = [0, 72, 144, 216, 288].map((deg) => {
    const rad = (deg - 90) * Math.PI / 180;
    return <circle key={deg} cx={50 + 22 * Math.cos(rad)} cy={50 + 22 * Math.sin(rad)} r="7" fill="currentColor" />;
  });
  return (
    <svg viewBox="0 0 100 100" className="cg-mark cg-mark-o" focusable="false">
      <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="14" />
      {holes}
      <circle cx="50" cy="50" r="5" fill="currentColor" />
    </svg>
  );
}

export function Mark({ player }: { readonly player: Player }) {
  return player === 'X' ? <FilmStripX /> : <FilmReelO />;
}
