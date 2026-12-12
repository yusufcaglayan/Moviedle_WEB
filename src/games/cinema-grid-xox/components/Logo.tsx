/**
 * "FilmTacToe" with two letters drawn as film objects: the c of Tac is a curl
 * of film strip and the o of Toe is a spinning reel.
 */
export function Logo() {
  return (
    <h1 className="cg-logo" aria-label="FilmTacToe">
      <span aria-hidden="true">Film</span>
      <span className="cg-logo-tac" aria-hidden="true">
        Ta
        <svg className="cg-logo-c" viewBox="0 0 100 100" focusable="false">
          {/* film strip bent into a c */}
          <path d="M84 24 A40 40 0 1 0 84 76" fill="none" stroke="currentColor" strokeWidth="26" strokeLinecap="butt" />
          <path d="M84 24 A40 40 0 1 0 84 76" fill="none" stroke="#120d14" strokeWidth="5" strokeDasharray="7 9" transform="translate(0 0)" />
        </svg>
      </span>
      <span className="cg-logo-toe" aria-hidden="true">
        T
        <svg className="cg-logo-o" viewBox="0 0 100 100" focusable="false">
          <circle cx="50" cy="50" r="42" fill="currentColor" />
          {[0, 72, 144, 216, 288].map((deg) => {
            const rad = (deg - 90) * Math.PI / 180;
            return <circle key={deg} cx={50 + 23 * Math.cos(rad)} cy={50 + 23 * Math.sin(rad)} r="11" fill="#120d14" />;
          })}
          <circle cx="50" cy="50" r="6" fill="#120d14" />
        </svg>
        e
      </span>
    </h1>
  );
}
