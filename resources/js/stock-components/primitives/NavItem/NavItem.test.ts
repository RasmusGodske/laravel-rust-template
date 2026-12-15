import { describe, expect, it } from 'vitest';
import { renderNavItem } from './NavItem.harness';

/**
 * NavItem contract. Asserts BEHAVIOR and ARIA only — the row is a real anchor
 * (keyboard / middle-click / open-in-new-tab survive), it carries its href and
 * label, and the wrapper-computed `active` flag reaches the stable `data-active`
 * contract attribute. Never asserts classes, colours, or the active highlight
 * (that is a `--sidebar-accent` token concern, not behaviour).
 */
describe('NavItem', () => {
    it('renders a real anchor carrying the href and the slot label', () => {
        const n = renderNavItem({ href: '/reports' }, 'Reports');

        expect(n.link().tagName).toBe('A');
        expect(n.href()).toBe('/reports');
        expect(n.label()).toContain('Reports');
    });

    it('is not active by default', () => {
        expect(renderNavItem().isActive()).toBe(false);
    });

    it('reflects the wrapper-computed active flag on the row', () => {
        expect(renderNavItem({ active: true }).isActive()).toBe(true);
    });
});
