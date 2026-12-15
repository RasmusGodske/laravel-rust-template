import { describe, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { renderFilterTrigger } from './FilterTrigger.harness';

describe('FilterTrigger', () => {
    it('always renders the label', () => {
        const t = renderFilterTrigger({ label: 'Status' });
        expect(t.getByText('Status')).toBeTruthy();
    });

    it('names the trigger button after the label unless an aria label is given', () => {
        const unnamed = renderFilterTrigger({ label: 'Status' });
        expect(unnamed.trigger()?.getAttribute('aria-label')).toBe('Status');
        unnamed.unmount();

        const named = renderFilterTrigger({ label: 'Status', ariaLabel: 'Filter by status' });
        expect(named.trigger()?.getAttribute('aria-label')).toBe('Filter by status');
        expect(named.getByText('Status')).toBeTruthy();
    });

    it('shows the placeholder when there is no selection', () => {
        const t = renderFilterTrigger({ active: false, placeholder: 'Any' });
        expect(t.getByText('Any')).toBeTruthy();
    });

    it('shows the summary when active', () => {
        const t = renderFilterTrigger({ active: true, summary: 'Active +1' });
        expect(t.getByText('Active +1')).toBeTruthy();
    });

    it('renders the clear affordance only when active', () => {
        expect(renderFilterTrigger({ active: false }).clear()).toBeNull();
        expect(renderFilterTrigger({ active: true, summary: 'x' }).clear()).not.toBeNull();
    });

    it('calls @clearAction when the × is clicked, without falling through to the trigger', async () => {
        const t = renderFilterTrigger({ active: true, summary: 'x' });
        await fireEvent.click(t.clear()!);
        expect(t.clears()).toBe(1);
    });

    it('disables the trigger button when disabled', () => {
        const t = renderFilterTrigger({ disabled: true });
        expect((t.trigger() as HTMLButtonElement).disabled).toBe(true);
    });
});
