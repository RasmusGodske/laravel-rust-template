import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { SpinnerSize } from './Spinner.vue';
import { Spinner } from './index';

/**
 * Test harness for the Spinner primitive — the component-test analogue of a
 * Pest page object. Tests query by role and accessible name, never by class
 * strings.
 */
interface SpinnerHarness extends RenderResult {
    status(): HTMLElement;
    label(): string;
}

interface SpinnerOptions {
    size?: SpinnerSize;
    label?: string;
    class?: string;
    /** Pass aria-hidden="true" to suppress the status role (decorative use). */
    ariaHidden?: boolean;
}

function spinnerApi(utils: RenderResult): SpinnerHarness {
    // Scope to this render's container — so multiple instances don't cross-match.
    const container = utils.container as HTMLElement;
    const status = () => within(container).getByRole('status') as HTMLElement;

    return {
        ...utils,
        status,
        label: () => within(container).getByRole('status').textContent?.trim() ?? '',
    };
}

/** Render a Spinner with the given props. */
export function renderSpinner(options: SpinnerOptions = {}): SpinnerHarness {
    const { size, label, class: cls, ariaHidden } = options;
    return spinnerApi(
        render(Spinner, {
            props: {
                ...(size !== undefined && { size }),
                ...(label !== undefined && { label }),
                ...(cls !== undefined && { class: cls }),
                ...(ariaHidden !== undefined && { 'aria-hidden': String(ariaHidden) }),
            },
        }),
    );
}
