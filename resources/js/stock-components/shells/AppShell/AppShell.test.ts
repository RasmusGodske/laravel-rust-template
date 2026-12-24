import { describe, expect, it } from 'vitest';
import { renderAppShell } from './AppShell.harness';

/**
 * AppShell frame contract. Asserts BEHAVIOR/structure only: the title surfaces as
 * the current breadcrumb, an explicit trail renders in order, every chrome slot
 * (logo / nav / footer / topbar-actions / content) renders, and the sidebar
 * toggle is present. Never asserts classes or layout geometry.
 */
describe('AppShell', () => {
    it('uses the title as the current-page breadcrumb when no trail is given', () => {
        expect(renderAppShell({ title: 'Invoices' }).currentCrumb()).toBe('Invoices');
    });

    it('renders an explicit breadcrumb trail in order, last as current page', () => {
        const s = renderAppShell({
            title: 'Edit',
            breadcrumbs: [{ name: 'Users', link: '/users' }, { name: 'Jane', link: '/users/1' }, { name: 'Edit' }],
        });
        expect(s.crumbLabels()).toEqual(['Users', 'Jane', 'Edit']);
        expect(s.currentCrumb()).toBe('Edit');
    });

    it('renders the content slot', () => {
        const s = renderAppShell();
        expect(s.content()).not.toBeNull();
        expect(s.hasText('Page content here')).toBe(true);
    });

    it('renders the logo, nav, sidebar-footer, and topbar-actions slots', () => {
        const s = renderAppShell();
        expect(s.hasText('Acme')).toBe(true); // logo
        expect(s.hasText('Dashboard nav')).toBe(true); // nav
        expect(s.hasText('Footer region')).toBe(true); // sidebar-footer
        expect(s.hasText('New')).toBe(true); // topbar-actions
    });

    it('exposes the sidebar toggle control', () => {
        expect(renderAppShell().sidebarToggle()).not.toBeNull();
    });

    // The one place a class is the contract: the padding around the content is exactly what `edgeToEdgeOnPhone` changes.
    it('edgeToEdgeOnPhone drops the content padding below the sm breakpoint and keeps it from sm up', () => {
        const padded = renderAppShell().content()?.firstElementChild as HTMLElement;
        expect(padded.className).toContain('mx-3');
        const flushOnPhone = renderAppShell({ edgeToEdgeOnPhone: true }).content()?.firstElementChild as HTMLElement;
        expect(flushOnPhone.className).not.toContain(' mx-3');
        expect(flushOnPhone.className).toContain('sm:mx-5');
        expect(flushOnPhone.className).toContain('lg:mx-9');
    });

    it('fullWidth wins over edgeToEdgeOnPhone: no padding at any width', () => {
        const flush = renderAppShell({ fullWidth: true, edgeToEdgeOnPhone: true }).content()?.firstElementChild as HTMLElement;
        expect(flush.className).not.toContain('mx-');
    });

    it('leaves the title out of the top bar when the page says its own name (titleInBar false)', () => {
        const s = renderAppShell({ title: 'Invoices', titleInBar: false });
        expect(s.crumbLabels()).toEqual([]);
        expect(s.sidebarToggle()).not.toBeNull();
        expect(s.hasText('Page content here')).toBe(true);
    });

    it('still shows a trail when titleInBar is false and a trail is given', () => {
        const s = renderAppShell({ title: 'Edit', titleInBar: false, breadcrumbs: [{ name: 'Users', link: '/users' }, { name: 'Edit' }] });
        expect(s.crumbLabels()).toEqual(['Users', 'Edit']);
    });
});
