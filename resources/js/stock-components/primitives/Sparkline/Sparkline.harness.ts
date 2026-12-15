import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { SparklineIntent } from './Sparkline.vue';
import { Sparkline } from './index';

/**
 * Test harness for the Sparkline primitive — the component-test analogue of a
 * Pest page object. The svg has no role (decorative by default), so it is found
 * by tag inside the render's container. Tests assert presence, path data and
 * aria, never classes or pixel geometry (happy-dom has none).
 */
interface SparklineHarness extends RenderResult {
    /** The svg, or null when nothing rendered (empty series). */
    chart(): SVGSVGElement | null;
    /** The `d` attribute of the stroked line, or null when nothing rendered. */
    linePath(): string | null;
}

interface SparklineOptions {
    values: number[];
    intent?: SparklineIntent;
    height?: number;
    attrs?: Record<string, string>;
}

function sparklineApi(utils: RenderResult): SparklineHarness {
    const chart = () => (utils.container as HTMLElement).querySelector('svg');
    const linePath = () => chart()?.querySelectorAll('path')[1]?.getAttribute('d') ?? null;
    return { ...utils, chart, linePath };
}

/** Render a Sparkline with the given props. */
export function renderSparkline(options: SparklineOptions): SparklineHarness {
    const { values, intent, height, attrs } = options;
    return sparklineApi(
        render(Sparkline, {
            props: {
                values,
                ...(intent !== undefined && { intent }),
                ...(height !== undefined && { height }),
            },
            attrs,
        }),
    );
}
