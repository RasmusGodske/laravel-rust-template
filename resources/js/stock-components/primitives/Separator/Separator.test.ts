import { describe, expect, it } from 'vitest';
import { renderSeparator } from './Separator.harness';

describe('Separator', () => {
    it('renders an element', () => {
        const s = renderSeparator();
        expect(s.root()).toBeTruthy();
    });

    it('is decorative by default (role="none", not a semantic separator)', () => {
        const s = renderSeparator();
        expect(s.root().getAttribute('role')).toBe('none');
        expect(s.queryByRole('separator')).toBeNull();
    });

    it('exposes a semantic separator when decorative is false', () => {
        const s = renderSeparator({ decorative: false });
        expect(s.getByRole('separator')).toBeTruthy();
    });

    it('marks vertical orientation on a semantic separator', () => {
        const s = renderSeparator({ decorative: false, orientation: 'vertical' });
        expect(s.getByRole('separator').getAttribute('aria-orientation')).toBe('vertical');
    });

    it('omits aria-orientation for a horizontal separator (the role default)', () => {
        const s = renderSeparator({ decorative: false, orientation: 'horizontal' });
        expect(s.getByRole('separator').getAttribute('aria-orientation')).toBeNull();
    });
});
