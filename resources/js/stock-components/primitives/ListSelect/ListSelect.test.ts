import { describe, expect, it } from 'vitest';
import { renderListSelect } from './ListSelect.harness';

describe('ListSelect', () => {
    it('hands back the option a person presses, as its own value', async () => {
        const list = renderListSelect();

        await list.click('Team Order Totals');

        expect(list.value()).toBe(3);
        expect(list.option('Team Order Totals').getAttribute('aria-selected')).toBe('true');
    });

    it('does not take a disabled option', async () => {
        const list = renderListSelect();

        await list.click('Archived Projects Q4');

        expect(list.value()).toBeNull();
        expect(list.option('Archived Projects Q4').getAttribute('aria-disabled')).toBe('true');
    });

    it('draws what the option slot says, and the heading over the list', () => {
        const list = renderListSelect({ heading: 'Select Data Source' });

        expect(list.getAllByText('Columns: 9')).toHaveLength(3);
        expect(list.getByText('Select Data Source')).toBeTruthy();
    });

    it('scrolls at the height it is given', () => {
        const list = renderListSelect({ height: '186px' });

        expect((list.container.querySelector('[data-slot="list-select-scroller"]') as HTMLElement).style.height).toBe('186px');
    });
});
