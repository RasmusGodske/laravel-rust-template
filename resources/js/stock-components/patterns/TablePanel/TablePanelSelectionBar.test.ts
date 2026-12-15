import { describe, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { renderTablePanelSelectionBar } from './TablePanelSelectionBar.harness';

describe('TablePanelSelectionBar', () => {
    it('shows the selected count', () => {
        const b = renderTablePanelSelectionBar({ count: 3 });
        expect(b.text()).toContain('3 selected');
    });

    it('uses the singular item label for a count of one', () => {
        const b = renderTablePanelSelectionBar({ count: 1, itemLabel: 'user' });
        expect(b.text()).toContain('1 user selected');
    });

    it('pluralises the item label for counts above one', () => {
        const b = renderTablePanelSelectionBar({ count: 3, itemLabel: 'user' });
        expect(b.text()).toContain('3 users selected');
    });

    it('renders the action buttons from the default slot', () => {
        const b = renderTablePanelSelectionBar({ actionLabel: 'Bulk edit' });
        expect(b.action('Bulk edit')).not.toBeNull();
    });

    it('calls @clearAction when "Clear selection" is clicked', async () => {
        const b = renderTablePanelSelectionBar();
        await fireEvent.click(b.clearButton());
        expect(b.clears()).toBe(1);
    });
});
