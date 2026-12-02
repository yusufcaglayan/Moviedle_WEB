import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { syntheticMovie } from '../test-fixtures';
import { HintPanel } from './HintPanel';
import { GiveUpControl } from './GiveUpControl';

const target = { ...syntheticMovie, castHints: ['TEST ONLY: Actor'] };
describe('Usher hint presentation', () => {
  it('shows three punch marks and appends readable notes in usage order', () => {
    const html = renderToStaticMarkup(<HintPanel target={target} guesses={[]} used={['actor', 'releaseYear']} completed={false} language="en" onHint={() => {}} />);
    expect(html).toContain('ASK THE USHER');
    expect(html.match(/<i\b/g)).toHaveLength(3);
    expect(html.match(/class="is-spent"/g)).toHaveLength(2);
    expect(html.indexOf('USHER’S NOTE 1/3')).toBeLessThan(html.indexOf('USHER’S NOTE 2/3'));
    expect(html).toContain('1 hint remaining');
    expect(html).toContain('Hints don’t increase your guess count.');
  });
  it('disables a spent token and uses a separate confirmation for giving up', () => {
    const html = renderToStaticMarkup(<HintPanel target={target} guesses={[]} used={['actor', 'releaseYear', 'genres']} completed={false} language="en" onHint={() => {}} />);
    expect(html).toContain('disabled=""');
    expect(html).toContain('USHER’S NOTE 3/3');
    const giveUp = renderToStaticMarkup(<GiveUpControl completed={false} language="en" onReveal={() => {}} />);
    expect(giveUp).toContain('Give up?');
    expect(giveUp).toContain('Reveal the answer?');
    expect(giveUp).toContain('Keep playing');
    expect(giveUp).not.toContain('streak');
  });
});
