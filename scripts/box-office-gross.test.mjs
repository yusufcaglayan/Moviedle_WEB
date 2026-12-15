import { describe, expect, it } from 'vitest';
import { parseInfoboxGross } from './box-office-gross.mjs';

describe('infobox gross parser', () => {
  it('reads millions, billions, plain figures and templates', () => {
    expect(parseInfoboxGross(' $2.924 billion<ref name="BOM"/>')).toBe(2_924_000_000);
    expect(parseInfoboxGross(' $81.4&nbsp;million<ref name="NUM">{{cite web|url=x|title=$5 million}}</ref>')).toBe(81_400_000);
    expect(parseInfoboxGross(' {{US$|407.1 million}}')).toBe(407_100_000);
    expect(parseInfoboxGross(' $28,341,469')).toBe(28_341_469);
    expect(parseInfoboxGross(' $5–6 million')).toBe(5_000_000);
  });
  it('takes the largest of several figures (re-releases)', () => {
    expect(parseInfoboxGross(' $1.843 billion (original)<br />$2.264 billion (total)')).toBe(2_264_000_000);
  });
  it('ignores other currencies', () => {
    expect(parseInfoboxGross(' ₹1,200 crore ($150 million)')).toBeNull();
    expect(parseInfoboxGross(' HK$30 million')).toBeNull();
    expect(parseInfoboxGross(' £20 million')).toBeNull();
    expect(parseInfoboxGross(' {{Estimation}}')).toBeNull();
  });
});
