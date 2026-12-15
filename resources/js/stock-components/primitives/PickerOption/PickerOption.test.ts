import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/vue';
import { renderPickerOption } from './PickerOption.harness';

describe('PickerOption', () => {
    it('shows the name', () => {
        expect(renderPickerOption({ name: 'Nordlys Biler' }).nameText()).toBe('Nordlys Biler');
    });

    it('draws no bold part without a search', () => {
        expect(renderPickerOption({ name: 'Nordlys Biler' }).boldParts()).toEqual([]);
    });

    it('bolds the part of the name matching the search, ignoring case and accents', () => {
        const option = renderPickerOption({ name: 'Østerlund', query: 'OSTER' });

        expect(option.boldParts()).toEqual(['Øster']);
        expect(option.nameText()).toBe('Østerlund');
    });

    it('shows a second line only when there is one', () => {
        expect(renderPickerOption({ name: 'Nordlys' }).secondLine()).toBeNull();
        expect(renderPickerOption({ name: 'Nordlys', secondary: 'Aarhus' }).secondLine()).toBe('Aarhus');
    });

    it('draws a tick only when selected', () => {
        expect(renderPickerOption({ name: 'Nordlys' }).hasTick()).toBe(false);
        expect(renderPickerOption({ name: 'Nordlys', selected: true }).hasTick()).toBe(true);
    });

    it('renders what the entity puts in the leading and trailing slots', () => {
        renderPickerOption({ name: 'Nordlys', leading: 'NB', trailing: 'Active' });

        expect(screen.getByTestId('leading').textContent).toBe('NB');
        expect(screen.getByTestId('trailing').textContent).toBe('Active');
    });
});
