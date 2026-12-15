import { describe, expect, it } from 'vitest';
import { renderSkeleton } from './Skeleton.harness';

describe('Skeleton', () => {
    it('renders a placeholder element', () => {
        const s = renderSkeleton();
        expect(s.box()).toBeTruthy();
    });

    it('is decorative (aria-hidden)', () => {
        const s = renderSkeleton();
        expect(s.box().getAttribute('aria-hidden')).toBe('true');
    });

    it('accepts sizing utilities via class', () => {
        const s = renderSkeleton({ class: 'h-4 w-48' });
        expect(s.box()).toBeTruthy();
    });
});
