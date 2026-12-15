import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Database } from 'lucide-vue-next';
import { DetailHeader } from './index';

/**
 * Test harness for the DetailHeader pattern — the component-test analogue of a
 * Pest page object. Tests query by role and accessible name, never by class strings.
 *
 * Queries are scoped to `utils.container` so multiple instances can coexist in
 * one test without cross-matching.
 */

interface DetailHeaderHarness extends RenderResult {
    /** Find heading at the given level containing the title text. */
    heading(level?: 1 | 2 | 3 | 4 | 5 | 6): HTMLElement;
    /** Query for the eyebrow text node, or null when absent. */
    eyebrow(text: string): HTMLElement | null;
    /** Query for the badge chip by its visible text value, or null when absent. */
    badge(value: string | number): HTMLElement | null;
    /** Whether the icon slot rendered (any content in the tile div). */
    hasIcon(): boolean;
    /** Whether the actions slot rendered. */
    hasActions(): boolean;
}

interface DetailHeaderOptions {
    eyebrow?: string;
    badge?: string | number | null;
    badgeLabel?: string;
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    iconSlot?: boolean;
    actionsSlot?: boolean;
    actionsLabel?: string;
}

export function renderDetailHeader(title: string, options: DetailHeaderOptions = {}): DetailHeaderHarness {
    const { eyebrow, badge = null, badgeLabel, headingLevel = 2, iconSlot = false, actionsSlot = false, actionsLabel = 'Action' } = options;

    const utils = render(DetailHeader, {
        props: {
            title,
            ...(eyebrow !== undefined && { eyebrow }),
            ...(badge !== null && badge !== undefined && { badge }),
            ...(badgeLabel !== undefined && { badgeLabel }),
            headingLevel,
        },
        slots: {
            ...(iconSlot && {
                icon: () => h(Database, { class: 'size-5', 'aria-hidden': 'true' }),
            }),
            ...(actionsSlot && {
                actions: () => h('button', { type: 'button' }, actionsLabel),
            }),
        },
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        heading: (level = headingLevel) => scope().getByRole('heading', { level }) as HTMLElement,
        eyebrow: (text: string) => scope().queryByText(text) as HTMLElement | null,
        // Badge renders the value verbatim — query by the exact text string
        badge: (value: string | number) => scope().queryByText(String(value)) as HTMLElement | null,
        hasIcon: () => scope().queryByRole('img', { hidden: true }) !== null || utils.container.querySelector('[aria-hidden="true"] svg') !== null,
        hasActions: () => scope().queryByRole('button') !== null,
    };
}
