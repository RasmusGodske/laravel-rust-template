import { fireEvent, render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { FormField } from '@/stock-components/patterns/FormField';
import { PickerPopover } from '@/stock-components/patterns/PickerPopover';
import { PickerOption } from '@/stock-components/primitives/PickerOption';
import { PickerInput } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the PickerInput pattern (page-object analogue). It plays the entity: the input
 * is given the chosen record's name, its `#popover` slot holds a PickerPopover without a trigger,
 * and picking a record sets the name. The popover content is teleported to document.body, so the
 * open list is reached through `screen`.
 */
interface PickerInputHarness extends RenderResult {
    /** Every search text the popover asked for, in order. */
    searches: string[];
    /** How many times the clear button was pressed. */
    clears(): number;
    input(): HTMLElement;
    clickInput(): Promise<void>;
    press(key: string): Promise<void>;
    clearButton(): HTMLElement | null;
    pressClear(): Promise<void>;
    isOpen(): boolean;
    searchValue(): string;
    pickOption(name: string): Promise<void>;
    /** What the input shows: the chosen name, or the placeholder. */
    shownText(): string;
}

interface PickerInputOptions {
    name?: string;
    secondary?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Wrap the input in a FormField, which says whether the field is required. */
    field?: { label: string; required?: boolean; error?: string };
    leading?: string;
    trailing?: string;
}

const ROWS = [
    { id: 1, name: 'Nordlys Biler' },
    { id: 2, name: 'Østerlund Ejendomme' },
];

export function renderPickerInput(options: PickerInputOptions = {}): PickerInputHarness {
    const name = ref(options.name);
    const open = ref(false);
    const searches: string[] = [];
    let clears = 0;

    const input = () =>
        h(
            PickerInput,
            {
                componentEnvironment: createComponentEnvironment(),
                name: name.value,
                secondary: options.secondary,
                placeholder: options.placeholder,
                disabled: options.disabled,
                open: open.value,
                'onUpdate:open': (value: boolean) => {
                    open.value = value;
                },
                onClear: () => {
                    clears++;
                    name.value = undefined;
                },
            },
            {
                ...(options.leading !== undefined && { leading: () => h('span', { 'data-testid': 'leading' }, options.leading) }),
                ...(options.trailing !== undefined && { trailing: () => h('span', { 'data-testid': 'trailing' }, options.trailing) }),
                popover: ({ initialSearch }: { initialSearch: string }) =>
                    h(
                        PickerPopover<{ id: number; name: string }>,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            result: { rows: ROWS, total: ROWS.length, loading: false, error: null },
                            initialSearch,
                            open: open.value,
                            'onUpdate:open': (value: boolean) => {
                                open.value = value;
                            },
                            onSearch: (query: string) => searches.push(query),
                            onPick: (row: { id: number; name: string }) => {
                                name.value = row.name;
                            },
                        },
                        {
                            option: ({
                                row,
                                option,
                            }: {
                                row: { id: number; name: string };
                                option: { query: string; selected: boolean; active: boolean };
                            }) => h(PickerOption, { name: row.name, ...option }),
                        },
                    ),
            },
        );

    const utils = render(
        defineComponent({
            setup() {
                return () => (options.field === undefined ? input() : h(FormField, { ...options.field }, { default: input }));
            },
        }),
    );

    const field = options.field;
    const inputElement = () => (field === undefined ? (utils.container.querySelector('button') as HTMLElement) : screen.getByLabelText(field.label));

    return {
        ...utils,
        searches,
        clears: () => clears,
        input: inputElement,
        clickInput: async () => {
            await fireEvent.click(inputElement());
        },
        press: async key => {
            await fireEvent.keyDown(inputElement(), { key });
        },
        clearButton: () => screen.queryByRole('button', { name: 'Clear selection' }),
        pressClear: async () => {
            await fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
        },
        isOpen: () => screen.queryByRole('dialog') !== null,
        searchValue: () => (screen.getByRole('combobox', { name: 'Search by name' }) as HTMLInputElement).value,
        pickOption: async optionName => {
            await fireEvent.click(await screen.findByRole('option', { name: new RegExp(optionName) }));
        },
        shownText: () => inputElement().textContent?.trim() ?? '',
    };
}
