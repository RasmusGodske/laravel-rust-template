/**
 * Sparkline geometry — a pure function from a list of numbers to SVG path data.
 *
 * Lives apart from the component because happy-dom has no layout geometry, so
 * the maths is unit tested directly instead of through a rendered SVG.
 */

/** Width of the drawing space. The svg stretches it to its box (preserveAspectRatio="none"). */
export const SPARKLINE_WIDTH = 100;

/** Vertical room, in drawing units, kept free above and below the line so its stroke is not clipped. */
const SPARKLINE_PADDING = 2;

interface SparklinePaths {
    /** Path data for the stroked line. */
    line: string;
    /** Path data for the soft fill: the line closed down to the bottom edge. */
    area: string;
}

function format(value: number): string {
    return String(Math.round(value * 100) / 100);
}

/**
 * Turn values (oldest first) into line and area path data inside a
 * `SPARKLINE_WIDTH` × `height` drawing space.
 *
 * - An empty list returns `null` (nothing to draw).
 * - A flat series (all values equal, including all zeros) or a single value has
 *   no range to scale against, so it draws a flat line at the baseline instead
 *   of dividing by zero.
 * - Otherwise the lowest value sits on the baseline and the highest at the top.
 */
export function sparklinePaths(values: readonly number[], height: number): SparklinePaths | null {
    if (values.length === 0) {
        return null;
    }

    const top = SPARKLINE_PADDING;
    const baseline = height - SPARKLINE_PADDING;
    const lowest = Math.min(...values);
    const highest = Math.max(...values);
    const range = highest - lowest;

    const points: Array<[number, number]> =
        values.length === 1 || range === 0
            ? [
                  [0, baseline],
                  [SPARKLINE_WIDTH, baseline],
              ]
            : values.map((value, index): [number, number] => [
                  (index * SPARKLINE_WIDTH) / (values.length - 1),
                  baseline - ((value - lowest) / range) * (baseline - top),
              ]);

    const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${format(x)} ${format(y)}`).join(' ');
    const lastX = points[points.length - 1][0];
    const area = `${line} L${format(lastX)} ${format(height)} L${format(points[0][0])} ${format(height)} Z`;

    return { line, area };
}
