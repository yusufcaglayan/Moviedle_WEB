import type { Player } from '../domain/match';

/**
 * The two marks use each player's ink: a pink X for Mr. Pink and an orange
 * ring for Mr. Orange. The rough ink edge comes from the
 * shared `#cg-ink` filter that the page defines once (see InkFilter).
 */
function StampX() {
  return (
    <svg viewBox="0 0 100 100" className="cg-mark cg-mark-x" focusable="false">
      <g filter="url(#cg-ink)" fill="currentColor">
        <path d="M17 22 L28 12 L52 39 L74 11 L86 22 L62 50 L88 78 L76 89 L51 61 L26 90 L13 79 L40 50 Z" />
      </g>
    </svg>
  );
}

function StampO() {
  return (
    <svg viewBox="0 0 100 100" className="cg-mark cg-mark-o" focusable="false">
      <g filter="url(#cg-ink)">
        <circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" strokeWidth="15" />
      </g>
    </svg>
  );
}

export function Mark({ player }: { readonly player: Player }) {
  return player === 'X' ? <StampX /> : <StampO />;
}

/** Rough, slightly patchy stamp-ink edge. Rendered once per page. */
export function InkFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <filter id="cg-ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" result="rough" />
        <feComponentTransfer in="noise" result="patchy"><feFuncA type="discrete" tableValues="1 1 1 .55 1 1 .7 1" /></feComponentTransfer>
        <feComposite in="rough" in2="patchy" operator="in" />
      </filter>
    </svg>
  );
}
