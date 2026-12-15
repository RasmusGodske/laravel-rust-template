import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import type { Component } from 'vue';
import { ListSelect } from './index';

const OPTIONS = [
    { value: 1, label: 'Team Activity This Year' },
    { value: 2, label: 'Archived Projects Q4', disabled: true },
    { value: 3, label: 'Team Order Totals' },
];

interface ListSelectHarness extends RenderResult {
    list(): HTMLElement;
    option(label: string): HTMLElement;
    /** The chosen value, as the page holds it. */
    value(): unknown;
    click(label: string): Promise<void>;
}

/** A list inside a reactive wrapper that binds v-model, with rows that draw a name and a line under it. */
export function renderListSelect(extra: Record<string, unknown> = {}): ListSelectHarness {
    const state = ref<unknown>(null);
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        ListSelect as Component,
                        {
                            options: OPTIONS,
                            ariaLabel: 'Data sources',
                            modelValue: state.value,
                            'onUpdate:modelValue': (next: unknown) => (state.value = next),
                            ...extra,
                        },
                        {
                            option: ({ option }: { option: { label: string } }) =>
                                h('div', [h('span', option.label), h('span', { class: 'text-xs' }, 'Columns: 9')]),
                        },
                    );
            },
        }),
    );
    const view = within(utils.container as HTMLElement);

    return {
        ...utils,
        list: () => view.getByRole('listbox'),
        option: label => view.getByRole('option', { name: label }),
        value: () => state.value,
        click: label => fireEvent.click(view.getByRole('option', { name: label })),
    };
}
