export function toLetterboxdSlug(title: string): string | null {
  const slug = title.normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || null;
}

export function letterboxdPageUrls(title: string, releaseYear: number | null): readonly string[] {
  const slug = toLetterboxdSlug(title);
  if (!slug) return [];
  const candidates = releaseYear === null ? [slug] : [`${slug}-${releaseYear}`, slug];
  return [...new Set(candidates.map((candidate) => `https://letterboxd.com/film/${candidate}/`))];
}

function normalizeName(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en-US').normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function jsonLdObjects(value: unknown): readonly Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(jsonLdObjects);
  if (!value || typeof value !== 'object') return [];
  const object = value as Record<string, unknown>;
  return [object, ...Object.values(object).flatMap(jsonLdObjects)];
}

function parseJsonLdScripts(html: string): readonly Record<string, unknown>[] {
  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  return scripts.flatMap((match) => {
    const source = match[1];
    if (!source) return [];
    const json = source
      .replace(/^\s*\/\*\s*<!\[CDATA\[\s*\*\/\s*/, '')
      .replace(/\s*\/\*\s*\]\]>\s*\*\/\s*$/, '');
    try {
      return jsonLdObjects(JSON.parse(json));
    } catch {
      return [];
    }
  });
}

export function parseLetterboxdJsonLd(
  html: string,
  expectedTitle: string,
  expectedYear: number | null,
): number | null {
  for (const object of parseJsonLdScripts(html)) {
    const aggregateRating = object.aggregateRating;
    if (!aggregateRating || typeof aggregateRating !== 'object') continue;
    const rating = aggregateRating as Record<string, unknown>;
    const value = typeof rating.ratingValue === 'number'
      ? rating.ratingValue
      : typeof rating.ratingValue === 'string' ? Number(rating.ratingValue) : Number.NaN;
    const name = typeof object.name === 'string' ? object.name : null;
    const dateCreated = typeof object.dateCreated === 'string' ? object.dateCreated : null;
    const year = dateCreated ? Number(dateCreated.slice(0, 4)) : null;
    if (!name || normalizeName(name) !== normalizeName(expectedTitle)) continue;
    if (expectedYear !== null && year !== expectedYear) continue;
    if (!Number.isFinite(value) || value < 0 || value > 5) continue;
    return value;
  }
  return null;
}
