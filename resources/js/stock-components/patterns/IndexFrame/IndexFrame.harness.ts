import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Library } from 'lucide-vue-next';
import { IndexFrame } from './index';

/**
 * Test harness for the IndexFrame pattern. Tests query by role and text, never by class strings. The body is whatever
 * the test hands the frame, as a page would hand it a table panel or a grid of cards.
 */
interface IndexFrameHarness extends RenderResult {
    /** The page `h1`. */
    heading(): HTMLElement;
    /** Whether the description text is shown. */
    hasText(text: string): boolean;
    /** Whether the #icon slot rendered an icon tile. */
    hasIcon(): boolean;
    /** The action buttons in the header, by name, or null. */
    action(name: string): HTMLElement | null;
    /** The body's content, found by its text. */
    body(text: string): HTMLElement | null;
}

interface IndexFrameOptions {
    description?: string;
    icon?: boolean;
    actions?: string;
    body?: string;
}

export function renderIndexFrame(title: string, options: IndexFrameOptions = {}): IndexFrameHarness {
    const { description, icon = false, actions, body = 'The body' } = options;
    const utils = render(IndexFrame, {
        props: { title, ...(description !== undefined && { description }) },
        slots: {
            ...(icon && { icon: () => h(Library, { class: 'size-5', 'aria-hidden': 'true' }) }),
            ...(actions !== undefined && { actions: () => h('button', { type: 'button' }, actions) }),
            default: () => h('p', body),
        },
    });
    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        heading: () => scope().getByRole('heading', { level: 1 }) as HTMLElement,
        hasText: (text: string) => scope().queryByText(text) !== null,
        hasIcon: () => utils.container.querySelector('[aria-hidden="true"] svg') !== null,
        action: (name: string) => scope().queryByRole('button', { name }) as HTMLElement | null,
        body: (text: string) => scope().queryByText(text) as HTMLElement | null,
    };
}
