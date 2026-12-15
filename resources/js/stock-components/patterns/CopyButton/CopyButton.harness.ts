import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Link2 } from 'lucide-vue-next';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';
import { CopyButton } from './index';

/**
 * Test harness for the CopyButton pattern — the component-test analogue of a
 * Pest page object. Tests query by role and accessible text, never by class strings.
 *
 * Queries are scoped to `utils.container` so multiple instances can coexist in
 * one test without cross-matching.
 */

interface CopyButtonHarness extends RenderResult {
    /** The underlying button element. */
    button(): HTMLButtonElement;
    /** Whether the idle label text (default slot) is visible. */
    hasIdleLabel(label: string): boolean;
    /** Whether the "Copied!" state label is visible. */
    hasCopiedLabel(label?: string): boolean;
    /** Whether the icon slot content rendered in idle state. */
    hasCustomIcon(): boolean;
}

interface CopyButtonOptions {
    value?: string;
    copiedLabel?: string;
    duration?: number;
    defaultSlot?: string;
    iconSlot?: boolean;
}

export function renderCopyButton(options: CopyButtonOptions = {}): CopyButtonHarness {
    const { value = 'https://example.com', copiedLabel = 'Copied!', duration, defaultSlot = 'Copy link', iconSlot = false } = options;

    const utils = render(CopyButton, {
        props: {
            componentEnvironment: createComponentEnvironment(),
            value,
            copiedLabel,
            ...(duration !== undefined && { duration }),
        },
        slots: {
            default: () => defaultSlot,
            ...(iconSlot && {
                icon: () => h(Link2, { class: 'mr-1.5 size-3.5', 'aria-hidden': 'true' }),
            }),
        },
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        button: () => scope().getByRole('button') as HTMLButtonElement,
        hasIdleLabel: (label: string) => scope().queryByText(label) !== null,
        hasCopiedLabel: (label = copiedLabel) => scope().queryByText(label) !== null,
        hasCustomIcon: () => utils.container.querySelector('svg[aria-hidden="true"]') !== null,
    };
}
