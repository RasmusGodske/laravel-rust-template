import { fireEvent, render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h, ref, defineComponent } from 'vue';
import type { Component } from 'vue';
import { FormField } from '@/stock-components/patterns/FormField';
import { Combobox } from './index';
import type { ComboboxOption } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the Combobox primitive (page-object analogue).
 *
 * Scope note: reka-ui's ComboboxContent is teleported to document.body and
 * positioned using layout APIs happy-dom doesn't provide — so opening the
 * menu and selecting an option is a browser-test concern. What IS isolated and
 * assertable here is the trigger's FormField wiring (id / aria-invalid /
 * aria-required / aria-describedby), the placeholder display, the clear
 * button's presence when clearable + value set, and v-model round-trips.
 *
 * Teleported content: use screen.findBy* (document-scoped, async) when
 * asserting open state. Use within(container) for the trigger.
 */
export const OPTIONS: ComboboxOption[] = [
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'archived', label: 'Archived' },
];

interface ComboboxHarness extends RenderResult {
    /** The trigger button element (role=combobox). */
    trigger(): HTMLElement;
    /** The button's visible text (placeholder or selected label). */
    triggerText(): string;
    /** aria-invalid === "true". */
    isInvalid(): boolean;
    /** aria-required === "true". */
    isRequired(): boolean;
    /** The aria-describedby id list, or null when none. */
    describedBy(): string | null;
    /** The trigger's resolved id. */
    id(): string;
    /** The "Clear selection" button inside the trigger, or null when absent. */
    clearButton(): HTMLElement | null;
}

function comboboxApi(utils: RenderResult): ComboboxHarness {
    // The UI SDK's ComboboxTrigger is a <button data-slot="combobox-trigger">; the
    // clear button inside it is a different button.
    const trigger = () => {
        const el = (utils.container as HTMLElement).querySelector('button[data-slot="combobox-trigger"]');
        if (!el) throw new Error('Combobox trigger button not found');
        return el as HTMLElement;
    };

    const clearButton = () => (utils.container as HTMLElement).querySelector<HTMLElement>('button[aria-label="Clear selection"]');

    return {
        ...utils,
        trigger,
        triggerText: () => trigger().textContent?.trim() ?? '',
        isInvalid: () => trigger().getAttribute('aria-invalid') === 'true',
        isRequired: () => trigger().getAttribute('aria-required') === 'true',
        describedBy: () => trigger().getAttribute('aria-describedby'),
        id: () => trigger().id,
        clearButton,
    };
}

/** Standalone Combobox (no FormField). Supplies a default options list. */
export function renderCombobox(props: Record<string, unknown> = {}): ComboboxHarness {
    return comboboxApi(render(Combobox, { props: { componentEnvironment: createComponentEnvironment(), options: OPTIONS, ...props } }));
}

/** Combobox wired inside a FormField, to assert the injected contract on the trigger. */
export function renderComboboxInField(fieldProps: Record<string, unknown> = {}): ComboboxHarness {
    return comboboxApi(
        render(FormField, {
            props: { label: 'Status', ...fieldProps },
            slots: { default: () => h(Combobox, { componentEnvironment: createComponentEnvironment(), options: OPTIONS }) },
        }),
    );
}

/**
 * Combobox mounted in a reactive wrapper so v-model round-trips can be asserted.
 * Returns the harness API + a `value` getter that reflects the current model.
 */
export function renderComboboxWithModel(initialValue: string | number | null = null, extraProps: Record<string, unknown> = {}) {
    const state = ref<string | number | null>(initialValue);

    const Wrapper = defineComponent({
        setup: () => () =>
            h(Combobox as Component, {
                componentEnvironment: createComponentEnvironment(),
                options: OPTIONS,
                modelValue: state.value,
                'onUpdate:modelValue': (v: string | number | null) => {
                    state.value = v;
                },
                ...extraProps,
            }),
    });

    const utils = render(Wrapper);

    return {
        ...comboboxApi(utils),
        value: () => state.value,
    };
}

/** Options under two headings plus one without, for the grouped list and local filtering. */
const GROUPED_OPTIONS: ComboboxOption[] = [
    { value: 'any', label: 'Any field' },
    { value: 'name', label: 'Name', group: 'Fields' },
    { value: 'amount', label: 'Amount', group: 'Fields' },
    { value: 'created_at', label: 'Created at', group: 'System' },
];

interface OpenComboboxHarness extends ComboboxHarness {
    /** The open list — awaited (reka portals it a tick after mount). */
    findList(): Promise<HTMLElement>;
    /** Labels of the options in the list, in order. */
    optionLabels(): string[];
    /** Each heading with the labels listed under it, in order. */
    groups(): { heading: string; options: string[] }[];
    /** The search input inside the list (searchable mode). */
    searchInput(): HTMLInputElement;
    /** Types into the search input. */
    typeSearch(text: string): Promise<void>;
}

/**
 * Combobox mounted OPEN (v-model:open = true) on a selected value, so the
 * teleported list can be read. Selection by pointer stays a browser-test concern.
 */
export function renderOpenCombobox(selectedValue: string | number | null, extraProps: Record<string, unknown> = {}): OpenComboboxHarness {
    const harness = comboboxApi(
        render(Combobox, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                options: GROUPED_OPTIONS,
                modelValue: selectedValue,
                open: true,
                ...extraProps,
            },
        }),
    );
    const list = () => document.body.querySelector<HTMLElement>('[data-slot="combobox-list"]');
    const labelsIn = (root: ParentNode) => [...root.querySelectorAll('[data-slot="combobox-item"]')].map(item => item.textContent?.trim() ?? '');

    return {
        ...harness,
        findList: () => screen.findByRole('listbox'),
        optionLabels: () => labelsIn(list() ?? document.body),
        groups: () =>
            [...(list()?.querySelectorAll('[data-slot="combobox-group"]') ?? [])].map(group => ({
                heading: group.querySelector('[data-slot="combobox-group-label"]')?.textContent?.trim() ?? '',
                options: labelsIn(group),
            })),
        searchInput: () => {
            const input = document.body.querySelector<HTMLInputElement>('[data-slot="combobox-input"]');
            if (!input) throw new Error('Combobox search input not found');
            return input;
        },
        typeSearch: async (text: string) => {
            const input = document.body.querySelector<HTMLInputElement>('[data-slot="combobox-input"]');
            if (!input) throw new Error('Combobox search input not found');
            input.value = text;
            await fireEvent.input(input);
        },
    };
}
