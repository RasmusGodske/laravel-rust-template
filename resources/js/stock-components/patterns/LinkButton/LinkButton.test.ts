import { describe, expect, it } from 'vitest';
import { renderLinkButton } from './LinkButton.harness';

/**
 * LinkButton behavior tests — asserts the link contract (role, href, target),
 * never class strings.
 */
describe('LinkButton', () => {
    it('renders a link (not a button) to its href with its slot label', () => {
        const l = renderLinkButton({ href: '/invoices/42' }, 'View invoice');
        expect(l.href()).toBe('/invoices/42');
        expect(l.text()).toBe('View invoice');
        expect(l.opensInNewTab()).toBe(false);
    });

    it('opens external links in a new tab without leaking the opener', () => {
        const l = renderLinkButton({ href: 'https://example.com', external: true });
        expect(l.opensInNewTab()).toBe(true);
        expect(l.link().getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('stays a link with size="inline" for links inside running text', () => {
        const l = renderLinkButton({ href: '/items?uses=list-price', variant: 'link', size: 'inline' }, 'See what uses it');
        expect(l.href()).toBe('/items?uses=list-price');
        expect(l.text()).toBe('See what uses it');
    });
});
