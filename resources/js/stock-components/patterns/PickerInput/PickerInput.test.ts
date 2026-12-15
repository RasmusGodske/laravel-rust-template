import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/vue';
import { renderPickerInput } from './PickerInput.harness';

describe('PickerInput', () => {
    describe('what it shows', () => {
        it('shows the placeholder, Select… unless replaced, while nothing is chosen', () => {
            expect(renderPickerInput().shownText()).toBe('Select…');
        });

        it('shows a replaced placeholder', () => {
            expect(renderPickerInput({ placeholder: 'Choose a company' }).shownText()).toBe('Choose a company');
        });

        it('shows the chosen name with its second line, and the slots', () => {
            const picker = renderPickerInput({ name: 'Nordlys Biler', secondary: 'Aarhus', leading: 'NB', trailing: 'Active' });

            expect(picker.shownText()).toContain('Nordlys Biler');
            expect(picker.shownText()).toContain('Aarhus');
            expect(screen.getByTestId('leading').textContent).toBe('NB');
            expect(screen.getByTestId('trailing').textContent).toBe('Active');
        });

        it('shows no slots while nothing is chosen', () => {
            renderPickerInput({ leading: 'NB', trailing: 'Active' });

            expect(screen.queryByTestId('leading')).toBeNull();
            expect(screen.queryByTestId('trailing')).toBeNull();
        });
    });

    describe('in a FormField', () => {
        it('is found through its label', () => {
            const picker = renderPickerInput({ field: { label: 'Company' } });

            expect(picker.input().tagName).toBe('BUTTON');
        });

        it('is marked invalid when the field has an error', () => {
            const picker = renderPickerInput({ field: { label: 'Company', error: 'Pick one' } });

            expect(picker.input().getAttribute('aria-invalid')).toBe('true');
        });

        it('is marked required when the field is required', () => {
            const picker = renderPickerInput({ field: { label: 'Company', required: true } });

            expect(picker.input().getAttribute('aria-required')).toBe('true');
        });
    });

    describe('clear', () => {
        it('is offered for an optional field with a value', () => {
            const picker = renderPickerInput({ name: 'Nordlys Biler', field: { label: 'Company' } });

            expect(picker.clearButton()).not.toBeNull();
        });

        it('is not offered for a required field', () => {
            const picker = renderPickerInput({ name: 'Nordlys Biler', field: { label: 'Company', required: true } });

            expect(picker.clearButton()).toBeNull();
        });

        it('is not offered without a value', () => {
            expect(renderPickerInput({ field: { label: 'Company' } }).clearButton()).toBeNull();
        });

        it('is not offered on a disabled field', () => {
            expect(renderPickerInput({ name: 'Nordlys Biler', disabled: true }).clearButton()).toBeNull();
        });

        it('empties the value, keeps focus on the input and does not open it', async () => {
            const picker = renderPickerInput({ name: 'Nordlys Biler', field: { label: 'Company' } });

            await picker.pressClear();

            expect(picker.clears()).toBe(1);
            expect(picker.shownText()).toBe('Select…');
            expect(picker.clearButton()).toBeNull();
            expect(document.activeElement).toBe(picker.input());
            expect(picker.isOpen()).toBe(false);
        });
    });

    describe('opening', () => {
        it('opens on click', async () => {
            const picker = renderPickerInput();

            await picker.clickInput();

            expect(await screen.findByRole('dialog')).toBeTruthy();
            expect(picker.isOpen()).toBe(true);
        });

        it('opens on Down and on Up', async () => {
            const down = renderPickerInput();
            await down.press('ArrowDown');
            expect(await screen.findByRole('dialog')).toBeTruthy();
            down.unmount();

            const up = renderPickerInput();
            await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
            await up.press('ArrowUp');
            expect(await screen.findByRole('dialog')).toBeTruthy();
        });

        it('opens on typing a letter and starts the search with it', async () => {
            const picker = renderPickerInput();

            await picker.press('n');

            await screen.findByRole('dialog');
            expect(picker.searchValue()).toBe('n');
            expect(picker.searches).toEqual(['n']);
        });

        it('does not open on a space, a shortcut or a non-printing key', async () => {
            const picker = renderPickerInput();

            await picker.press(' ');
            await picker.press('Shift');
            await picker.press('Tab');

            expect(picker.isOpen()).toBe(false);
        });

        it('does not open when disabled', async () => {
            const picker = renderPickerInput({ disabled: true });

            await picker.clickInput();
            await picker.press('ArrowDown');

            expect(picker.isOpen()).toBe(false);
        });

        it('starts the next search empty when opened by click after a typed letter', async () => {
            const picker = renderPickerInput();
            await picker.press('n');
            await screen.findByRole('dialog');
            await picker.press('Escape');
            await waitFor(() => expect(picker.isOpen()).toBe(false));

            await picker.clickInput();
            await screen.findByRole('dialog');

            expect(picker.searchValue()).toBe('');
        });
    });

    describe('picking', () => {
        it('shows the picked record, closes and returns focus to the input', async () => {
            const picker = renderPickerInput({ field: { label: 'Company' } });
            await picker.clickInput();

            await picker.pickOption('Østerlund');

            expect(picker.shownText()).toContain('Østerlund Ejendomme');
            await waitFor(() => expect(picker.isOpen()).toBe(false));
            await waitFor(() => expect(document.activeElement).toBe(picker.input()));
        });
    });
});
