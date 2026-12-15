import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import type { Component } from 'vue';
import { SegmentedControl } from './index';

/**
 * Test harness for the SegmentedControl primitive (page-object analogue). It is a
 * `role="radiogroup"` of `role="radio"` buttons with v-model + arrow-key nav.
 *
 * The component is mounted inside a tiny wrapper that holds reactive state and
 * binds v-model, so tests read as behaviour ("click Grid → Grid is checked")
 * rather than introspecting emitted events.
 */
const OPTIONS = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' },
    { value: 'map', label: 'Map' },
];

interface SegmentedHarness extends RenderResult {
    group(): HTMLElement;
    option(label: string): HTMLElement;
    /** Label of the currently-checked option, or null. */
    checkedLabel(): string | null;
    /** The bound model value. */
    value(): unknown;
    click(label: string): Promise<void>;
    pressArrowRight(): Promise<void>;
}

/**
 * @param initial  initial model value
 * @param extra    extra props to pass/override (e.g. `{ disabled: true }` or `{ options }`)
 */
export function renderSegmented(initial = 'list', extra: Record<string, unknown> = {}): SegmentedHarness {
    const state = ref<unknown>(initial);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    // Cast: SegmentedControl is a generic component, which h()'s typed
                    // overloads can't resolve; runtime is unaffected.
                    h(SegmentedControl as Component, {
                        options: OPTIONS,
                        ariaLabel: 'View mode',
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
    const option = (label: string) => view.getByRole('radio', { name: label });

    return {
        ...utils,
        group,
        option,
        checkedLabel: () =>
            view
                .getAllByRole('radio')
                .find(r => r.getAttribute('aria-checked') === 'true')
                ?.textContent?.trim() ?? null,
        value: () => state.value,
        click: (label: string) => fireEvent.click(option(label)),
        // UI SDK's radio group moves with the arrow keys from the checked item (the one tab stop).
        pressArrowRight: () => {
            const checked = view.getAllByRole('radio').find(r => r.getAttribute('aria-checked') === 'true');
            checked?.focus();
            return fireEvent.keyDown(checked as HTMLElement, { key: 'ArrowRight' });
        },
    };
}
