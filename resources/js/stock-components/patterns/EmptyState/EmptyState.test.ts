import { describe, expect, it } from 'vitest';
import { renderEmptyState } from './EmptyState.harness';

describe('EmptyState', () => {
    it('renders the required title', () => {
        const e = renderEmptyState('No results found');
        expect(e.title().textContent).toBe('No results found');
    });

    it('renders an optional description when provided', () => {
        const descText = 'There are no messages yet.';
        const e = renderEmptyState('Empty inbox', { description: descText });
        expect(e.description(descText)?.textContent).toBe(descText);
    });

    it('does not render description text when omitted', () => {
        const e = renderEmptyState('Nothing here');
        expect(e.description('There are no messages yet.')).toBeNull();
    });

    it('renders slot content when provided', () => {
        const e = renderEmptyState('No data', { slot: 'Add item' });
        expect(e.hasSlot()).toBe(true);
    });

    it('renders without slot when none is provided', () => {
        const e = renderEmptyState('Empty list');
        expect(e.hasSlot()).toBe(false);
    });
});
