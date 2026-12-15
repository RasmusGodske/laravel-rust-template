import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { StatusDotIntent, StatusDotSize } from './StatusDot.vue';
import { StatusDot } from './index';

/**
 * Test harness for the StatusDot primitive — the component-test analogue of a
 * Pest page object. StatusDot has no text content, so the harness exposes the
 * rendered root element directly. Tests assert behaviour/aria, never classes.
 */
interface StatusDotHarness extends RenderResult {
    dot(): HTMLElement;
}

interface StatusDotOptions {
    intent?: StatusDotIntent;
    size?: StatusDotSize;
    pulse?: boolean;
    /** When set, the dot becomes a meaningful standalone status (role + label). */
    label?: string;
    class?: string;
}

function statusDotApi(utils: RenderResult): StatusDotHarness {
    // The primitive renders a single root span; expose it for existence checks.
    const dot = () => utils.container.firstElementChild as HTMLElement;

    return { ...utils, dot };
}

/** Render a StatusDot with the given props. */
export function renderStatusDot(options: StatusDotOptions = {}): StatusDotHarness {
    const { intent, size, pulse, label, class: cls } = options;
    return statusDotApi(
        render(StatusDot, {
            props: {
                ...(intent !== undefined && { intent }),
                ...(size !== undefined && { size }),
                ...(pulse !== undefined && { pulse }),
                ...(cls !== undefined && { class: cls }),
                // Promote to a meaningful status via attr fallthrough (overrides
                // the default aria-hidden="true").
                ...(label !== undefined && { 'aria-label': label, role: 'status', 'aria-hidden': 'false' }),
            },
        }),
    );
}
