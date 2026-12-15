import { describe, expect, it, vi } from 'vitest';
import { renderNavAction } from './NavAction.harness';

/**
 * NavAction contract. Asserts BEHAVIOR/ARIA only: it is a real button carrying its
 * label, and it emits `click` on activation (the wrapper decides what happens).
 * Never asserts classes or the collapsed highlight.
 */
describe('NavAction', () => {
    it('renders a native button carrying the slot label', () => {
        const a = renderNavAction({}, 'Search customers');
        expect(a.button().tagName).toBe('BUTTON');
        expect(a.label()).toContain('Search customers');
    });

    it('emits click when activated', async () => {
        const onClick = vi.fn();
        const a = renderNavAction({ onClick: onClick });
        await a.click();
        expect(onClick).toHaveBeenCalledOnce();
    });
});
