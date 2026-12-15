import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { NumberInput } from './index';

/**
 * Test harness for the NumberInput primitive — the component-test analogue of a
 * Pest page object. Mounts the component inside a reactive wrapper that holds
 * the model state so tests assert resulting state ("clear → null") rather than
 * introspecting emitted events.
 *
 * Queries are role-first (`getByRole('textbox')`) — the ARIA role the UI SDK
 * assigns to NumberFieldInput.
 */

interface NumberInputHarness extends RenderResult {
    /** The underlying control, resolved by its ARIA spinbutton role. */
    input(): HTMLInputElement;
    /** The current bound model value. */
    value(): number | null;
    /** aria-invalid === "true" on the input. */
    isInvalid(): boolean;
    /** aria-required === "true" on the input. */
    isRequired(): boolean;
    /** The aria-describedby attribute value, or null when absent. */
    describedBy(): string | null;
    /** The input's resolved id. */
    id(): string;
    /** Whether the increment button is rendered. */
    hasIncrementButton(): boolean;
    /** Whether the decrement button is rendered. */
    hasDecrementButton(): boolean;
    /** Clear the input by firing an input event with empty string. */
    clearInput(): Promise<void>;
}

/**
 * Mount a standalone NumberInput (no FormField) inside a reactive wrapper.
 *
 * @param initial  Initial model value (number | null).
 * @param extra    Extra props to pass/override (e.g. `{ steppers: true }`).
 */
export function renderNumberInput(initial: number | null = null, extra: Record<string, unknown> = {}): NumberInputHarness {
    const state = ref<number | null>(initial);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(NumberInput, {
                        modelValue: state.value,
                        'onUpdate:modelValue': (v: number | null) => {
                            state.value = v;
                        },
                        ...extra,
                    });
            },
        }),
    );

    const view = within(utils.container as HTMLElement);
    const input = () => view.getByRole('textbox') as HTMLInputElement;

    return {
        ...utils,
        input,
        value: () => state.value,
        isInvalid: () => input().getAttribute('aria-invalid') === 'true',
        isRequired: () => input().getAttribute('aria-required') === 'true',
        describedBy: () => input().getAttribute('aria-describedby'),
        id: () => input().id,
        hasIncrementButton: () => !!view.queryByRole('button', { name: /increment|increase|\+/i }),
        hasDecrementButton: () => !!view.queryByRole('button', { name: /decrement|decrease|-/i }),
        clearInput: async () => {
            const el = input();
            await fireEvent.input(el, { target: { value: '' } });
        },
    };
}
