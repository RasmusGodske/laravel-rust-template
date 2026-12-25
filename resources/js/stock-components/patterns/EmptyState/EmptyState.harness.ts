import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Inbox } from 'lucide-vue-next';
import { EmptyState } from './index';

/**
 * Test harness for the EmptyState pattern — the component-test analogue of a
 * Pest page object. Tests query by role and text, never by class strings.
 */
interface EmptyStateHarness extends RenderResult {
    title(): HTMLElement;
    description(text: string): HTMLElement | null;
    hasSlot(): boolean;
}

interface EmptyStateOptions {
    title?: string;
    description?: string;
    slot?: string;
}

function emptyStateApi(utils: RenderResult, title: string): EmptyStateHarness {
    const scope = () => utils.container as HTMLElement;

    return {
        ...utils,
        title: () => within(scope()).getByText(title) as HTMLElement,
        // Query by the exact description text so we don't rely on paragraph role
        // availability (which varies across happy-dom versions).
        description: (text: string) => within(scope()).queryByText(text) as HTMLElement | null,
        hasSlot: () => within(scope()).queryByRole('button') !== null,
    };
}

/** Render EmptyState with an Inbox icon and given options. */
export function renderEmptyState(title: string, options: EmptyStateOptions = {}): EmptyStateHarness {
    const { description, slot } = options;
    return emptyStateApi(
        render(EmptyState, {
            props: {
                icon: Inbox,
                uxDecision: 'empty-display.nothing-yet',
                title,
                ...(description !== undefined && { description }),
            },
            slots: slot
                ? {
                      default: () => h('button', { type: 'button' }, slot),
                  }
                : undefined,
        }),
        title,
    );
}
