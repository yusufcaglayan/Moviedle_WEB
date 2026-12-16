/** The usher, cap and all: beside the usher heading and on the hint ticket. */
export function UsherIcon({ className = 'md-usher-icon' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path className="md-usher-cap" d="M13 15.5c0-4 5-7 11-7s11 3 11 7v2.5H13z" />
    <path className="md-usher-brim" d="M11 18h26v3H11z" />
    <circle className="md-usher-face" cx="24" cy="27" r="7" />
    <path className="md-usher-coat" d="M10 46c0-8 6-12 14-12s14 4 14 12z" />
    <path className="md-usher-trim" d="M24 34v12M20 38h-3M31 38h-3" />
  </svg>;
}
