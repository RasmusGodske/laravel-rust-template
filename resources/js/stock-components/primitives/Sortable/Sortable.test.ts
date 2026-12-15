import { describe, expect, it } from 'vitest';
import { renderSortable } from './Sortable.harness';

describe('Sortable', () => {
    it('draws the rows in the order of the list', () => {
        const sortable = renderSortable();

        expect(sortable.rowNames()).toEqual(['Total expense', 'Total value', 'Percentage']);
    });

    it("holds the new order after a person's drop", async () => {
        const sortable = renderSortable();

        const names = await sortable.drop(0, 2);

        expect(names).toEqual(['Total value', 'Percentage', 'Total expense']);
    });
});
