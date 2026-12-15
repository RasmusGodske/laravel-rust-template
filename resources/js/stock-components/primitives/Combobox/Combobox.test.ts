import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { render, screen } from '@testing-library/vue';
import { Combobox } from './index';
import { OPTIONS, renderCombobox, renderComboboxInField, renderComboboxWithModel, renderOpenCombobox } from './Combobox.harness';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Combobox's isolated contract: trigger wiring + placeholder + v-model.
 *
 * Selecting options by pointer needs real layout (reka-ui teleport +
 * positioning) → that's a Pest browser test concern, not Vitest. What we
 * cover here is the FormField inject wiring (id / aria-invalid / aria-required
 * / aria-describedby), placeholder display, v-model round-trips that don't
 * require menu interaction, and — with the list forced open via v-model:open,
 * which happy-dom renders fine — how options are grouped and locally filtered.
 */
describe('Combobox (standalone)', () => {
    it('shows the placeholder on the trigger when no value is selected', () => {
        expect(renderCombobox({ placeholder: 'Pick a status' }).triggerText()).toContain('Pick a status');
    });

    it('gets a stable id, overridable via the id prop', () => {
        expect(renderCombobox().id()).not.toBe('');
        expect(renderCombobox({ id: 'status-box' }).id()).toBe('status-box');
    });

    it('omits aria-invalid by default and sets it from the invalid prop', () => {
        expect(renderCombobox().isInvalid()).toBe(false);
        expect(renderCombobox().trigger().getAttribute('aria-invalid')).toBeNull();
        expect(renderCombobox({ invalid: true }).isInvalid()).toBe(true);
    });

    it('exposes no aria-required or aria-describedby without a FormField', () => {
        const c = renderCombobox();
        expect(c.isRequired()).toBe(false);
        expect(c.describedBy()).toBeNull();
    });
});

describe('Combobox (inside FormField)', () => {
    it('inherits invalid, required, and describedby on the trigger from the field', () => {
        const c = renderComboboxInField({ required: true, error: 'Status is required' });

        expect(c.isInvalid()).toBe(true);
        expect(c.isRequired()).toBe(true);
        expect(c.describedBy()).toBe(`${c.id()}-error`);
    });
});

describe('Combobox (open list)', () => {
    it("renders the list as the UI SDK's content, opened from the trigger, with the search input inside it", async () => {
        const c = renderOpenCombobox(null, { searchable: true });
        await c.findList();

        expect(document.body.querySelector('[data-slot="combobox-content"] [data-slot="combobox-input"]')).not.toBeNull();
        expect(c.trigger().getAttribute('aria-expanded')).toBe('true');
    });
});

describe('Combobox (clearable prop)', () => {
    it('shows no clear button when clearable is omitted, even when a value is selected', () => {
        // Regression guard for the Dropdown façade default-flip:
        // clearable was naive-ui's default=true; Combobox canonical default is false.
        // Omitting clearable (or passing false) must never render the × even when the
        // trigger displays a selected label — the Dropdown façade relies on this.
        const c = renderComboboxWithModel(OPTIONS[0].value); // has a selected value

        expect(c.clearButton()).toBeNull();
    });

    it('shows the clear button when clearable=true and a value is selected', () => {
        const c = renderComboboxWithModel(OPTIONS[0].value, { clearable: true });

        expect(c.clearButton()).not.toBeNull();
    });

    it('shows no clear button when clearable=true but no value is selected', () => {
        const c = renderComboboxWithModel(null, { clearable: true });

        expect(c.clearButton()).toBeNull();
    });
});

describe('Combobox (v-model contract)', () => {
    it('reflects a pre-selected value in trigger text and exposes it via value()', () => {
        // Mount with an initial selection matching the second option in OPTIONS
        const c = renderComboboxWithModel(OPTIONS[1].value);

        // Trigger should show the selected label, not a placeholder
        expect(c.triggerText()).toContain(OPTIONS[1].label);
        // value() reflects the initial model state
        expect(c.value()).toBe(OPTIONS[1].value);
    });

    it('starts with null value and shows no selected label when unset', () => {
        const c = renderComboboxWithModel(null, { placeholder: 'Select one' });

        expect(c.value()).toBeNull();
        expect(c.triggerText()).toContain('Select one');
    });
});

describe('Combobox (grouped options, local filtering)', () => {
    it('lists ungrouped options first, then each heading with its options', async () => {
        const c = renderOpenCombobox('amount');
        await c.findList();

        expect(c.optionLabels()).toEqual(['Any field', 'Name', 'Amount', 'Created at']);
        expect(c.groups()).toEqual([
            { heading: 'Fields', options: ['Name', 'Amount'] },
            { heading: 'System', options: ['Created at'] },
        ]);
    });

    it('opens with an empty search and every option, even on a selected value whose key is no label', async () => {
        // reka writes the selected key ("created_at") into the search input on open; read as a
        // search, it narrowed the list to nothing. The input must start empty instead.
        const c = renderOpenCombobox('created_at', { searchable: true, filterLocally: true });
        await c.findList();

        expect(c.searchInput().value).toBe('');
        expect(c.optionLabels()).toEqual(['Any field', 'Name', 'Amount', 'Created at']);
    });

    it('with filterLocally narrows the list to labels containing the typed text, ignoring case', async () => {
        const c = renderOpenCombobox(null, { searchable: true, filterLocally: true });
        await c.findList();

        await c.typeSearch('AM');

        expect(c.optionLabels()).toEqual(['Name', 'Amount']);
        expect(c.groups().map(group => group.heading)).toEqual(['Fields']);
    });

    it('keeps the trigger label of a selected option the typed text filtered out', async () => {
        const c = renderOpenCombobox('created_at', { searchable: true, filterLocally: true });
        await c.findList();

        await c.typeSearch('name');

        expect(c.optionLabels()).toEqual(['Name']);
        expect(c.triggerText()).toBe('Created at');
    });
});

describe('Combobox — the highlighted entry on open (same as before the conversion)', () => {
    const highlighted = () =>
        [...document.body.querySelectorAll('[data-slot="combobox-item"][data-highlighted]')].map(item => item.textContent?.trim());

    it('regression: opens with the first entry highlighted when nothing is selected', async () => {
        renderOpenCombobox(null, { searchable: true, filterLocally: true });

        await vi.waitFor(() => expect(highlighted()).toEqual(['Any field']));
    });

    it('regression: opens with the selected entry highlighted when there is one', async () => {
        renderOpenCombobox('amount', { searchable: true, filterLocally: true });

        await vi.waitFor(() => expect(highlighted()).toEqual(['Amount']));
    });
});

describe('Combobox (option and selected slots)', () => {
    const PEOPLE = [
        { value: 1, label: 'Ada Lovelace (ada@example.com)', data: { email: 'ada@example.com', initials: 'AL' } },
        { value: 2, label: 'Alan Turing (alan@example.com)', data: { email: 'alan@example.com', initials: 'AT' } },
    ];

    it("draws each list item with the page's `#option` slot, given the option and its data, and still names the item by its label", async () => {
        render(Combobox, {
            props: { componentEnvironment: createComponentEnvironment(), options: PEOPLE, modelValue: 2, open: true },
            slots: {
                option: ({ option, selected }: { option: { label: string; data: { initials: string } }; selected: boolean }) =>
                    h('span', { 'data-testid': 'person' }, `${option.data.initials}|${option.label}|${selected}`),
            },
        });
        await screen.findByRole('listbox');

        expect(screen.getAllByTestId('person').map(element => element.textContent)).toEqual([
            'AL|Ada Lovelace (ada@example.com)|false',
            'AT|Alan Turing (alan@example.com)|true',
        ]);
    });

    it('shows the single selected option on the trigger with the `#selected` slot, and the label when there is no slot or no value', () => {
        const withSlot = render(Combobox, {
            props: { componentEnvironment: createComponentEnvironment(), options: PEOPLE, modelValue: 1 },
            slots: {
                selected: ({ option }: { option: { data: { initials: string }; label: string } }) =>
                    h('span', `${option.data.initials} ${option.label}`),
            },
        });
        expect(withSlot.container.querySelector('button[data-slot="combobox-trigger"]')?.textContent?.trim()).toBe(
            'AL Ada Lovelace (ada@example.com)',
        );
        withSlot.unmount();

        const withoutSlot = render(Combobox, { props: { componentEnvironment: createComponentEnvironment(), options: PEOPLE, modelValue: 1 } });
        expect(withoutSlot.container.querySelector('button[data-slot="combobox-trigger"]')?.textContent?.trim()).toBe(
            'Ada Lovelace (ada@example.com)',
        );
        withoutSlot.unmount();

        const nothingChosen = render(Combobox, {
            props: { componentEnvironment: createComponentEnvironment(), options: PEOPLE, modelValue: null, placeholder: 'Pick a person' },
            slots: { selected: () => h('span', 'never') },
        });
        expect(nothingChosen.container.querySelector('button[data-slot="combobox-trigger"]')?.textContent?.trim()).toBe('Pick a person');
    });
});
