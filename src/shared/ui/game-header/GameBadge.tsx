/** Numbered marquee chip above each game's title, e.g. "03 · Blur Battle". */
export function GameBadge({ number, name }: { readonly number: number; readonly name: string }) {
  return <span className="game-badge">{String(number).padStart(2, '0')} · {name}</span>;
}
