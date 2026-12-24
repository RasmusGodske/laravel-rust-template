import { describe, expect, it } from 'vitest';
import { renderTablePanel } from './TablePanel.harness';

describe('TablePanel', () => {
    it('renders the full-bleed body (default slot)', () => {
        const p = renderTablePanel();
        expect(p.body()?.textContent).toBe('BODY');
    });

    it('lets a table wider than the panel scroll inside it, so no column is cut off', () => {
        const p = renderTablePanel();
        expect(p.container.querySelector('[data-testid="table-panel-body"]')?.className).toContain('overflow-x-auto');
    });

    it('renders the toolbar when the #toolbar slot is provided', () => {
        const p = renderTablePanel({ toolbar: '3 tasks' });
        expect(p.toolbar('3 tasks')).not.toBeNull();
    });

    it('does not render a toolbar region when the #toolbar slot is omitted', () => {
        const p = renderTablePanel();
        expect(p.toolbar('3 tasks')).toBeNull();
    });

    it('renders the selection row when the #selection slot is provided', () => {
        const p = renderTablePanel({ selection: '3 users selected' });
        expect(p.selection('3 users selected')).not.toBeNull();
    });

    it('does not render a selection row when the #selection slot is omitted', () => {
        const p = renderTablePanel();
        expect(p.selection('3 users selected')).toBeNull();
    });

    it('renders the footer when the #footer slot is provided', () => {
        const p = renderTablePanel({ footer: 'Showing 1–3 of 3' });
        expect(p.footer('Showing 1–3 of 3')).not.toBeNull();
    });

    it('does not render a footer region when the #footer slot is omitted', () => {
        const p = renderTablePanel();
        expect(p.footer('Showing 1–3 of 3')).toBeNull();
    });
});
