import { describe, expect, it } from 'vitest';
import { renderNavGroup } from './NavGroup.harness';

/**
 * NavGroup composition contract. Asserts BEHAVIOR only: the group renders its
 * label, the rows it is given compose inside it, and a collapsed group hides its
 * rows while an open one shows them. Never asserts classes or layout.
 */
describe('NavGroup', () => {
    it('renders the group label', () => {
        expect(renderNavGroup({ label: 'Compensation' }).label()).toBe('Compensation');
    });

    it('composes the nav rows it is given', () => {
        const g = renderNavGroup();
        expect(g.rows()).toHaveLength(2);
        expect(g.hasRow('Invoices')).toBe(true);
        expect(g.hasRow('Receipts')).toBe(true);
    });

    it('renders an unlabelled group when no label is given', () => {
        expect(renderNavGroup({ label: undefined }).label()).toBeNull();
    });

    describe('collapsible', () => {
        it('shows its rows when open', () => {
            const g = renderNavGroup({ collapsible: true, open: true });
            expect(g.hasRow('Invoices')).toBe(true);
        });

        it('hides its rows when closed', () => {
            const g = renderNavGroup({ collapsible: true, open: false });
            expect(g.hasRow('Invoices')).toBe(false);
        });
    });
});
