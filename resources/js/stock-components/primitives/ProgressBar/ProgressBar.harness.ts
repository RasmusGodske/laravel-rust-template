import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { ProgressBarIntent, ProgressBarSize } from './ProgressBar.vue';
import { ProgressBar } from './index';

/**
 * Test harness for the ProgressBar primitive — the component-test analogue of a
 * Pest page object. Queried by its `progressbar` role; tests assert
 * behaviour/aria (valuenow/min/max), never classes or pixel widths.
 */
interface ProgressBarHarness extends RenderResult {
    bar(): HTMLElement;
}

interface ProgressBarOptions {
    value?: number;
    max?: number;
    intent?: ProgressBarIntent;
    size?: ProgressBarSize;
    class?: string;
}

function progressBarApi(utils: RenderResult): ProgressBarHarness {
    // Scope to this render's container so loop tests that mount several bars
    // don't match across all of them (Testing Library binds the bare query to
    // document.body).
    const bar = () => within(utils.container as HTMLElement).getByRole('progressbar');
    return { ...utils, bar };
}

/** Render a ProgressBar with the given props. */
export function renderProgressBar(options: ProgressBarOptions = {}): ProgressBarHarness {
    const { value, max, intent, size, class: cls } = options;
    return progressBarApi(
        render(ProgressBar, {
            props: {
                ...(value !== undefined && { value }),
                ...(max !== undefined && { max }),
                ...(intent !== undefined && { intent }),
                ...(size !== undefined && { size }),
                ...(cls !== undefined && { class: cls }),
            },
        }),
    );
}
