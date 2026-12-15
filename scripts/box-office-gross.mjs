// Reads the US-dollar amount from a Wikipedia film infobox "gross" field.
/** "$2.924 billion", "{{US$|407.1 million}}", "$81,400,000", "$5–6 million" (lower bound). Largest amount wins. */
export function parseInfoboxGross(field) {
  let text = field
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\{\{\s*(?:US\$|USD)\s*\|\s*([^}|]+)[^}]*\}\}/gi, '$$$1')
    .replace(/\{\{\s*(?:nowrap|nobr)\s*\|([^}]*)\}\}/gi, '$1');
  const firstMoney = text.search(/[$₹£€¥₩]|\bRs\.?|\bINR\b|\bCN¥|\bRMB\b/);
  if (firstMoney === -1 || text[firstMoney] !== '$') return null;
  text = text.replace(/\b(?:HK|NT|A|C|NZ|S|R)\$/g, '¤');
  let best = null;
  for (const match of text.matchAll(/(?<![¤\w])\$\s*([\d][\d.,]*)(?:\s*(?:[–—-]|to)\s*\$?\s*[\d.,]+)?\s*(million|billion|mil\b|bn\b|m\b)?/gi)) {
    const unit = match[2]?.toLowerCase();
    const number = Number(match[1].replace(/,/g, '').replace(/\.$/, ''));
    if (!Number.isFinite(number)) continue;
    const value = unit?.startsWith('b') ? number * 1e9 : unit ? number * 1e6 : number;
    if (value >= 1e5 && (best === null || value > best)) best = Math.round(value);
  }
  return best;
}
