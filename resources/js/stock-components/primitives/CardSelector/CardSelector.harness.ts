import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import type { Component } from 'vue';
import { CardSelector } from './index';

/**
 * Test harness for the CardSelector primitive (page-object analogue). It is a
 * `role="radiogroup"` of `role="radio"` cards with v-model, 2-D arrow-key nav,
 * and a roving tabindex (only the selected/first card is tabbable).
 *
 * Mounted inside a wrapper that binds v-model so tests assert resulting state.
 */
const OPTIONS = [
    { value: 'starter', label: 'Starter' },
    { value: 'pro', label: 'Pro' },
    { value: 'scale', label: 'Scale' },
];

interface CardSelectorHarness extends RenderResult {
    group(): HTMLElement;
    card(label: string): HTMLElement;
    checkedLabel(): string | null;
    value(): unknown;
    /** tabindex of a card by label (roving tabindex assertion). */
    tabindexOf(label: string): string | null;
    click(label: string): Promise<void>;
    pressArrowRight(): Promise<void>;
}

export function renderCardSelector(initial = 'starter', extra: Record<string, unknown> = {}): CardSelectorHarness {
    const state = ref<unknown>(initial);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    // Cast: CardSelector is a generic component, which h()'s typed
                    // overloads can't resolve; runtime is unaffected.
                    h(CardSelector as Component, {
                        options: OPTIONS,
                        ariaLabel: 'Pricing',
                        modelValue: state.value,
                        'onUpdate:modelValue': (v: unknown) => {
                            state.value = v;
                        },
                        ...extra,
                    });
            },
        }),
    );

    const view = within(utils.container as HTMLElement);
    const group = () => view.getByRole('radiogroup');
    const card = (label: string) => view.getByRole('radio', { name: new RegExp(label) });

    return {
        ...utils,
        group,
        card,
        checkedLabel: () =>
            view
                .getAllByRole('radio')
                .find(r => r.getAttribute('aria-checked') === 'true')
                ?.textContent?.trim()
                .split('\n')[0]
                .trim() ?? null,
        value: () => state.value,
        tabindexOf: (label: string) => card(label).getAttribute('tabindex'),
        click: (label: string) => fireEvent.click(card(label)),
        pressArrowRight: () => fireEvent.keyDown(group(), { key: 'ArrowRight' }),
    };
}
