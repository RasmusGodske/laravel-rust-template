import { describe, expect, it } from 'vitest';
import { renderListRow } from './ListRow.harness';

describe('ListRow', () => {
    it('renders a list item with the title, the subtitle and both slots', () => {
        const row = renderListRow({ subtitle: 'Anna Larsen' });

        expect(row.item().textContent).toContain('Monthly summary');
        expect(row.hasText('Anna Larsen')).toBe(true);
        expect(row.hasText('AL')).toBe(true);
        expect(row.hasText('1.200,00 DKK')).toBe(true);
        expect(row.link()).toBeNull();
        expect(row.button()).toBeNull();
    });

    // A long title once ran over the trailing amount: `truncate` only clips a block, and the title was an inline span.
    it('lays the title out as a block so that a long one truncates instead of overlapping the trailing value', () => {
        const row = renderListRow();

        expect(row.title().classList.contains('block')).toBe(true);
        expect(row.title().classList.contains('truncate')).toBe(true);
    });

    it('renders its surface as a link when given an href', () => {
        const row = renderListRow({ href: '/invoices/4' });

        expect(row.link()?.getAttribute('href')).toBe('/invoices/4');
        expect(row.link()?.textContent).toContain('Monthly summary');
    });

    it('renders its surface as a button that emits click when clickable', async () => {
        const row = renderListRow({ clickable: true });

        expect(row.button()?.getAttribute('type')).toBe('button');
        await row.activate();

        expect(row.clicks()).toBe(1);
    });

    it('prefers the link when both href and clickable are set', () => {
        const row = renderListRow({ href: '/x', clickable: true });

        expect(row.link()).not.toBeNull();
        expect(row.button()).toBeNull();
    });

    it('keeps a control in #actions beside the link, not inside it', () => {
        const row = renderListRow({ href: '/x', withAction: true });

        expect(row.actionCheckbox()).not.toBeNull();
        expect(row.link()?.contains(row.actionCheckbox())).toBe(false);
        expect(row.item().contains(row.actionCheckbox())).toBe(true);
    });
});
