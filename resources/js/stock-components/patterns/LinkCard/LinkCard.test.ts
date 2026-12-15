import { describe, expect, it } from 'vitest';
import { renderLinkCard } from './LinkCard.harness';

describe('LinkCard', () => {
    it('renders as a link with the given href', () => {
        const c = renderLinkCard('Status', { href: '/app/customer_status' });
        expect(c.link('Status').getAttribute('href')).toBe('/app/customer_status');
    });

    it('renders the required title', () => {
        const c = renderLinkCard('Status');
        expect(c.title('Status').textContent).toBe('Status');
    });

    it('renders an optional description when provided', () => {
        const descText = 'View customer status, invoices and system statistics';
        const c = renderLinkCard('Status', { description: descText });
        expect(c.description(descText)?.textContent).toBe(descText);
    });

    it('does not render description text when omitted', () => {
        const c = renderLinkCard('Status');
        expect(c.description('View customer status, invoices and system statistics')).toBeNull();
    });

    it('falls back to a plain anchor when rendered standalone (no host link injected)', () => {
        const c = renderLinkCard('Status');
        expect(c.link('Status').tagName).toBe('A');
    });

    it('shows the count inside the link when it is above zero', () => {
        const c = renderLinkCard('Access requests', { description: 'Answer people who asked to join', count: 3 });
        expect(c.count()).toBe('3');
    });

    it('shows no count when it is zero or absent', () => {
        expect(renderLinkCard('Access requests', { count: 0 }).count()).toBeNull();
        expect(renderLinkCard('Status').count()).toBeNull();
    });
});
