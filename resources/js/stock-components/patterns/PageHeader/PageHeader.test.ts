import { describe, expect, it } from 'vitest';
import { renderPageHeader } from './PageHeader.harness';

describe('PageHeader', () => {
    it('renders the required title as an h1', () => {
        const h = renderPageHeader('Tasks');
        expect(h.heading().textContent).toBe('Tasks');
    });

    it('renders the description when provided', () => {
        const desc = 'A task is a piece of work assigned to a team member.';
        const h = renderPageHeader('Tasks', { description: desc });
        expect(h.description(desc)?.textContent).toBe(desc);
    });

    it('does not render a description when omitted', () => {
        const h = renderPageHeader('Tasks');
        expect(h.description('A task is a piece of work assigned to a team member.')).toBeNull();
    });

    it('renders the #icon slot (icon tile) when provided', () => {
        const h = renderPageHeader('Tasks', { iconSlot: true });
        expect(h.hasIcon()).toBe(true);
    });

    it('does not render an icon tile when no #icon slot is provided (plain variant)', () => {
        const h = renderPageHeader('Tasks', { iconSlot: false });
        expect(h.container.querySelector('[aria-hidden="true"]')).toBeNull();
    });

    it('renders the #actions slot when provided', () => {
        const h = renderPageHeader('Tasks', { actionsSlot: true, actionsLabel: 'New task' });
        expect(h.hasActions()).toBe(true);
    });

    it('does not render actions when the #actions slot is omitted', () => {
        const h = renderPageHeader('Tasks', { actionsSlot: false });
        expect(h.hasActions()).toBe(false);
    });

    // jsdom has no layout, so this reads the classes that keep the actions off the title on a narrow screen: the row wraps, and the actions stay at its end whether they share
    // the line or drop to the next.
    it('wraps, with the actions at the end of the row, so that on a phone they never sit over the title', () => {
        const h = renderPageHeader('A long name of a page that fills the line', { actionsSlot: true });
        const row = h.heading().parentElement!;
        expect(row.className).toContain('flex-wrap');
        expect(h.container.querySelector('button')!.parentElement!.className).toContain('ms-auto');
    });
});
