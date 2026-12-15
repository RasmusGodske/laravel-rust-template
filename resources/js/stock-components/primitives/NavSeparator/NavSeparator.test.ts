import { describe, expect, it } from 'vitest';
import { renderNavSeparator } from './NavSeparator.harness';

/**
 * NavSeparator contract. Asserts BEHAVIOR/ARIA only: the divider renders and is
 * purely decorative (not announced to assistive tech). Never asserts classes,
 * colour, or geometry.
 */
describe('NavSeparator', () => {
    it('renders a divider element', () => {
        expect(renderNavSeparator().separator()).not.toBeNull();
    });

    it('is decorative — not exposed as a semantic separator', () => {
        expect(renderNavSeparator().isSemanticSeparator()).toBe(false);
    });
});
