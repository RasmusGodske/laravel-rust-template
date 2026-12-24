import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { GuestFrame } from './index';

/** Test harness for GuestFrame: the heading and the body are found by role and text. */
interface GuestFrameHarness extends RenderResult {
    heading(): HTMLElement;
    hasText(text: string): boolean;
}

export function renderGuestFrame(title: string, options: { description?: string; body?: string } = {}): GuestFrameHarness {
    const utils = render(GuestFrame, {
        props: { title, ...(options.description !== undefined && { description: options.description }) },
        slots: { default: () => h('p', options.body ?? 'The body') },
    });
    const scope = () => within(utils.container as HTMLElement);
    return {
        ...utils,
        heading: () => scope().getByRole('heading', { level: 1 }) as HTMLElement,
        hasText: (text) => scope().queryByText(text) !== null,
    };
}
