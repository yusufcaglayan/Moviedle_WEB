/** Fixed, asymmetric paper fibres. No random re-render jitter. Coordinates use SVG objectBoundingBox. */
const teeth = [0, -2, 1, -4, 3, 1, -1, 4, -2, 0, 3, -3, 1, -1, 5, -2, 2, -4, 0, 2, -1, 3, -3, 1, -2, 4, 0, -3, 2, 1, -4, 3, -1, 2, -2, 0, 4, -3, 1, -1, 3, -2, 0];

function paperContour(): readonly (readonly [number, number])[] {
  const contour: [number, number][] = [[0, 0]];
  let seed = 731;
  let x = 0;
  while (x < 1000) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    x = Math.min(1000, x + 6 + seed % 29);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    contour.push([x / 1000, ((seed % 701) - 350) / 120]);
  }
  return contour;
}
const contour = paperContour();

export function tearGeometry(seam: number, height: number) {
  const safeHeight = Math.max(1, height);
  const points = contour.map(([x, fibre]) => [x, Math.max(.05, Math.min(.95, seam + fibre / safeHeight))] as const);
  const forward = points.map(([x, y]) => `${x},${y}`).join(' L ');
  const reverse = [...points].reverse().map(([x, y]) => `${x},${y}`).join(' L ');
  return {
    top: `M 0,0 L 1,0 L ${reverse} Z`,
    bottom: `M ${forward} L 1,1 L 0,1 Z`,
    edge: `M ${forward}`,
    fibres: points.filter((_, index) => index % 3 === 1).map(([x, y], index) => `M ${x - .001},${y - 1 / safeHeight} l ${index % 2 ? .002 : -.002},${-3 / safeHeight}`),
  };
}

/** Short nicks on the existing vertical coupon perforation. */
export const mainPerforation = `M 0,0 L 1,0 ${teeth.map((tooth, index) => `L ${1 - Math.abs(tooth) * .0016},${index / (teeth.length - 1)}`).join(' ')} L 0,1 Z`;
export const couponPerforation = `M 1,0 L 1,1 ${[...teeth].reverse().map((tooth, index) => `L ${Math.abs(tooth) * .003},${1 - index / (teeth.length - 1)}`).join(' ')} Z`;
export const mainPerforationEdge = `M 1,0 ${teeth.map((tooth, index) => `L ${1 - Math.abs(tooth) * .0016},${index / (teeth.length - 1)}`).join(' ')}`;
export const couponPerforationEdge = `M 0,0 ${teeth.map((tooth, index) => `L ${Math.abs(tooth) * .003},${index / (teeth.length - 1)}`).join(' ')}`;

/** Open only the broken perforation teeth; the paper below the front stays joined. */
export function admittedPerforation(progress: number, mainWidth: number, couponWidth: number, height: number) {
  const front = Math.max(0, Math.min(1, progress));
  const rows = Math.ceil(height / 6);
  const positions = [...new Set([0, front, 1, ...Array.from({ length: rows }, (_, i) => i / rows)])].sort((a, b) => a - b);
  const points = positions.map((y) => {
    const broken = y < front;
    const tooth = broken ? .45 + .85 * Math.sin(y * rows * Math.PI / 2) ** 2 : 0;
    const opening = broken ? 9 * Math.pow((front - y) / Math.max(front, .001), .8) * front : 0;
    return { y, main: 1 - (tooth + opening * .2) / mainWidth, coupon: (tooth + opening * .8) / couponWidth };
  });
  const mainEdge = points.map(({ main, y }) => `${main},${y}`).join(' L ');
  const couponEdge = points.map(({ coupon, y }) => `${coupon},${y}`).join(' L ');
  return {
    main: `M 0,0 L ${mainEdge} L 0,1 Z`,
    coupon: `M 1,0 L 1,1 L ${[...points].reverse().map(({ coupon, y }) => `${coupon},${y}`).join(' L ')} Z`,
    mainEdge: `M ${mainEdge}`,
    couponEdge: `M ${couponEdge}`,
  };
}
