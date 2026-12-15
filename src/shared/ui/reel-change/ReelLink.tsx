import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { reelChange } from './reel-change';

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  readonly to: string;
  /** Shown on the countdown leader, e.g. "FilmTacToe". */
  readonly reelTitle: string;
  readonly reel: number;
}

/** A link to another GuessIt game that plays the reel-change transition. */
export function ReelLink({ to, reelTitle, reel, onClick, ...rest }: Props) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.pathname === to) return;
    void reelChange({ to, title: reelTitle, reel });
  }
  return <a href={to} {...rest} onClick={handleClick} />;
}
