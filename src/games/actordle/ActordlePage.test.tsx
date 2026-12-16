import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { actorData } from '../../app/actordle-services';
import { ActordlePage } from './ActordlePage';

const launchDay = () => new Date('2026-12-16T09:00:00Z');

describe('Actordle page', () => {
  it('opens on an empty casting call: search box, locked clues, legend, menu link', () => {
    const html = renderToStaticMarkup(<ActordlePage data={actorData} now={launchDay} />);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('#1');
    expect(html).toContain('Unlocks in 3 tries');
    expect(html).toContain('Unlocks in 6 tries');
    expect(html).toContain('ad-legend');
    expect(html).not.toContain('ad-board');
    expect(html).not.toContain('ad-result');
    expect(html).toContain('href="/actordle"');
    expect(html).toContain('aria-current="page"');
  });
});
