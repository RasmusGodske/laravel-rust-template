import { describe, expect, it } from 'vitest';
import { renderDetailHeader } from './DetailHeader.harness';

describe('DetailHeader', () => {
    it('renders the title at the default heading level (h2)', () => {
        const h = renderDetailHeader('Acme Corp');
        expect(h.heading(2).textContent).toBe('Acme Corp');
    });

    it('renders the title at a custom heading level', () => {
        const h = renderDetailHeader('Invoices', { headingLevel: 1 });
        expect(h.heading(1).textContent).toBe('Invoices');
    });

    it('renders the eyebrow when provided', () => {
        const h = renderDetailHeader('Acme Corp', {
            eyebrow: 'DOCUMENT · Invoices',
        });
        expect(h.eyebrow('DOCUMENT · Invoices')).not.toBeNull();
        expect(h.eyebrow('DOCUMENT · Invoices')?.textContent).toBe('DOCUMENT · Invoices');
    });

    it('does not render eyebrow when omitted', () => {
        const h = renderDetailHeader('Acme Corp');
        expect(h.eyebrow('DOCUMENT · Invoices')).toBeNull();
    });

    it('renders the badge chip with its verbatim value when provided', () => {
        // DetailHeader renders the value as-is — no #-prefix, no id semantics.
        // The consumer (e.g. DataObjectShowHeader) is responsible for formatting.
        const h = renderDetailHeader('Acme Corp', { badge: 42 });
        expect(h.badge(42)).not.toBeNull();
        expect(h.badge(42)?.textContent?.trim()).toBe('42');
    });

    it('renders a string badge value verbatim', () => {
        const h = renderDetailHeader('Acme Corp', { badge: '#42' });
        expect(h.badge('#42')).not.toBeNull();
        expect(h.badge('#42')?.textContent?.trim()).toBe('#42');
    });

    it('does not render the badge chip when badge is null', () => {
        const h = renderDetailHeader('Acme Corp', { badge: null });
        expect(h.badge(42)).toBeNull();
    });

    it('renders the #icon slot when provided', () => {
        const h = renderDetailHeader('Acme Corp', { iconSlot: true });
        expect(h.hasIcon()).toBe(true);
    });

    it('does not render an icon tile when no #icon slot is provided', () => {
        const h = renderDetailHeader('Acme Corp', { iconSlot: false });
        // The tile div should not exist — icon-slot gates it
        expect(h.container.querySelector('[aria-hidden="true"]')).toBeNull();
    });

    it('renders the #actions slot when provided', () => {
        const h = renderDetailHeader('Acme Corp', {
            actionsSlot: true,
            actionsLabel: 'Copy link',
        });
        expect(h.hasActions()).toBe(true);
    });

    it('does not render actions when the #actions slot is omitted', () => {
        const h = renderDetailHeader('Acme Corp', { actionsSlot: false });
        expect(h.hasActions()).toBe(false);
    });
});
