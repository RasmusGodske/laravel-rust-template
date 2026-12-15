import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Library } from 'lucide-vue-next';
import { PageHeader } from './index';

/**
 * Test harness for the PageHeader pattern — the component-test analogue of a
 * Pest page object. Tests query by role and text, never by class strings.
 *
 * Queries are scoped to `utils.container` so multiple instances can coexist in
 * one test without cross-matching.
 */
interface PageHeaderHarness extends RenderResult {
    /** The page `h1` title element. */
    heading(): HTMLElement;
    /** Query for the description text node, or null when absent. */
    description(text: string): HTMLElement | null;
    /** Whether the #icon slot rendered (icon tile present). */
    hasIcon(): boolean;
    /** Whether the #actions slot rendered. */
    hasActions(): boolean;
}

interface PageHeaderOptions {
    description?: string;
    iconSlot?: boolean;
    actionsSlot?: boolean;
    actionsLabel?: string;
}

export function renderPageHeader(title: string, options: PageHeaderOptions = {}): PageHeaderHarness {
    const { description, iconSlot = false, actionsSlot = false, actionsLabel = 'New item' } = options;

    const utils = render(PageHeader, {
        props: {
            title,
            ...(description !== undefined && { description }),
        },
        slots: {
            ...(iconSlot && {
                icon: () => h(Library, { class: 'size-5', 'aria-hidden': 'true' }),
            }),
            ...(actionsSlot && {
                actions: () => h('button', { type: 'button' }, actionsLabel),
            }),
        },
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        heading: () => scope().getByRole('heading', { level: 1 }) as HTMLElement,
        description: (text: string) => scope().queryByText(text) as HTMLElement | null,
        hasIcon: () => utils.container.querySelector('[aria-hidden="true"] svg') !== null,
        hasActions: () => scope().queryByRole('button') !== null,
    };
}
