import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { NavSeparator } from './index';

/**
 * Test harness for the NavSeparator primitive (page-object analogue). NavSeparator
 * reads no sidebar context, so it mounts standalone. Tests assert the contract
 * (a present, non-semantic divider) — never classes or geometry.
 */
interface NavSeparatorHarness extends RenderResult {
    /** The rendered divider element. */
    separator(): HTMLElement;
    /** Whether it is exposed to assistive tech as a semantic separator. */
    isSemanticSeparator(): boolean;
}

/** Render a single NavSeparator. */
export function renderNavSeparator(props: Record<string, unknown> = {}): NavSeparatorHarness {
    const utils = render(NavSeparator, { props });
    const view = within(utils.container as HTMLElement);

    const separator = () => utils.container.querySelector('[data-sidebar="separator"]') as HTMLElement;

    return {
        ...utils,
        separator,
        // Decorative dividers are role="none"; assert it is NOT announced as a
        // semantic separator (the nav landmark + labels carry the structure).
        isSemanticSeparator: () => view.queryByRole('separator') !== null,
    };
}
